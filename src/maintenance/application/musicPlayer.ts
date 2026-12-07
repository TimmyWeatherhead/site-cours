/**
 * Plays the scores of the maintenance page in the browser (Web Audio): every
 * note is synthesised from the score, so no recording, no rights and no file
 * to download. The notes are scheduled a little ahead of the sound card's
 * clock, at each frame; when a piece ends, `next` gives the following one.
 * The drawing asks which notes were heard, at each frame.
 */
import { SOUND, TRAIL_SECONDS } from '../domain/maintenanceRules.ts'
import {
  frequency,
  noteSequence,
  scoreLength,
  type Note,
  type Score,
  type Tuning,
} from '../domain/score.ts'

interface AudioParamLike {
  value: number
  setValueAtTime(value: number, time: number): unknown
  linearRampToValueAtTime(value: number, time: number): unknown
  exponentialRampToValueAtTime(value: number, time: number): unknown
}
interface AudioNodeLike {
  connect(destination: unknown): unknown
}

/** The part of AudioContext used here, replaced in tests. */
export interface AudioContextLike {
  readonly currentTime: number
  readonly destination: unknown
  createOscillator(): AudioNodeLike & {
    type: string
    readonly frequency: AudioParamLike
    start(when: number): void
    stop(when: number): void
  }
  createGain(): AudioNodeLike & { readonly gain: AudioParamLike }
  close(): Promise<void>
}

export interface HeardNote {
  readonly midi: number
  readonly bar: number
  /** Seconds since the note was struck. */
  readonly age: number
}

export interface MusicPlayer {
  readonly playing: boolean
  /** The piece heard now, undefined when the music is off. */
  readonly current: Score | undefined
  /** Starts the music; call it from a click (browsers block sound otherwise). */
  start(): void
  /** Schedules the next notes in time; call it at each frame. */
  keepPlaying(): void
  stop(): void
  heardNotes(): HeardNote[]
}

export interface MusicPlayerOptions {
  readonly createContext: () => AudioContextLike
  readonly tuning: Tuning
  /** The piece to play after `previousId`, or the first one. */
  readonly next: (previousId?: string) => Score
}

interface Piece {
  readonly score: Score
  readonly notes: readonly Note[]
  /** Clock time of its first step. */
  readonly from: number
}

export function createMusicPlayer({
  createContext,
  tuning,
  next,
}: MusicPlayerOptions): MusicPlayer {
  let context: AudioContextLike | undefined
  let pieces: Piece[] = []
  let cursor = 0
  let struck: { midi: number; bar: number; time: number }[] = []

  const strike = (audio: AudioContextLike, midi: number, time: number, length: number) => {
    const end = time + length + SOUND.release
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(SOUND.silence, time)
    envelope.gain.linearRampToValueAtTime(SOUND.peak, time + SOUND.attack)
    envelope.gain.exponentialRampToValueAtTime(SOUND.silence, end)
    envelope.connect(audio.destination)
    for (const [multiple, share] of [
      [1, 1],
      [2, SOUND.overtoneShare],
    ] as const) {
      const oscillator = audio.createOscillator()
      oscillator.type = 'triangle'
      oscillator.frequency.value = frequency(midi, tuning) * multiple
      const level = audio.createGain()
      level.gain.value = share
      oscillator.connect(level)
      level.connect(envelope)
      oscillator.start(time)
      oscillator.stop(end)
    }
  }

  const begin = (score: Score, from: number) => {
    pieces = [...pieces.slice(-1), { score, notes: noteSequence(score), from }]
    cursor = 0
  }

  const schedule = (audio: AudioContextLike) => {
    const horizon = audio.currentTime + SOUND.lookAhead
    for (;;) {
      const piece = pieces[pieces.length - 1]
      if (piece === undefined) return
      const note = piece.notes[cursor]
      if (note !== undefined) {
        const time = piece.from + note.start
        if (time >= horizon) return
        strike(audio, note.midi, time, note.length)
        struck.push({ midi: note.midi, bar: note.bar, time })
        cursor++
        continue
      }
      const following = piece.from + scoreLength(piece.score) + SOUND.pieceGap
      if (following >= horizon) return
      begin(next(piece.score.id), following)
    }
  }

  return {
    get playing() {
      return context !== undefined
    },
    get current() {
      if (context === undefined) return undefined
      const now = context.currentTime
      const started = pieces.filter((piece) => piece.from <= now)
      return (started[started.length - 1] ?? pieces[0])?.score
    },
    start() {
      if (context !== undefined) return
      context = createContext()
      pieces = []
      struck = []
      begin(next(), context.currentTime + SOUND.lead)
      schedule(context)
    },
    keepPlaying() {
      if (context === undefined) return
      schedule(context)
      const now = context.currentTime
      struck = struck.filter((note) => now - note.time < TRAIL_SECONDS)
    },
    stop() {
      void context?.close()
      context = undefined
      pieces = []
      struck = []
    },
    heardNotes() {
      if (context === undefined) return []
      const now = context.currentTime
      return struck
        .filter((note) => note.time <= now && now - note.time < TRAIL_SECONDS)
        .map((note) => ({ midi: note.midi, bar: note.bar, age: now - note.time }))
    },
  }
}
