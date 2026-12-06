/**
 * Plays a score of the maintenance page in the browser (Web Audio): every
 * note is synthesised from the score, so no recording, no rights and no file
 * to download. The drawing asks which notes were heard, at each frame.
 */
import { SOUND, TRAIL_SECONDS } from '../domain/maintenanceRules.ts'
import { frequency, noteSequence, type Score, type Tuning } from '../domain/score.ts'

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
  /** Starts the music; call it from a click (browsers block sound otherwise). */
  start(): void
  /** Schedules the next round of the score in time; call it at each frame. */
  keepPlaying(): void
  stop(): void
  heardNotes(): HeardNote[]
}

export interface MusicPlayerOptions {
  readonly createContext: () => AudioContextLike
  readonly score: Score
  readonly tuning: Tuning
}

export function createMusicPlayer({
  createContext,
  score,
  tuning,
}: MusicPlayerOptions): MusicPlayer {
  const notes = noteSequence(score)
  const length = notes.length * score.stepSeconds
  let context: AudioContextLike | undefined
  let roundEnd = 0
  let struck: { midi: number; bar: number; time: number }[] = []

  const strike = (audio: AudioContextLike, midi: number, time: number) => {
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(SOUND.silence, time)
    envelope.gain.linearRampToValueAtTime(SOUND.peak, time + SOUND.attack)
    envelope.gain.exponentialRampToValueAtTime(SOUND.silence, time + SOUND.release)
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
      oscillator.stop(time + SOUND.release)
    }
  }

  const scheduleRound = (audio: AudioContextLike, from: number) => {
    for (const note of notes) {
      strike(audio, note.midi, from + note.start)
      struck.push({ midi: note.midi, bar: note.bar, time: from + note.start })
    }
    roundEnd = from + length
  }

  return {
    get playing() {
      return context !== undefined
    },
    start() {
      if (context !== undefined) return
      context = createContext()
      struck = []
      scheduleRound(context, context.currentTime + SOUND.lead)
    },
    keepPlaying() {
      if (context === undefined) return
      if (context.currentTime >= roundEnd - SOUND.lookAhead) scheduleRound(context, roundEnd)
      const now = context.currentTime
      struck = struck.filter((note) => now - note.time < TRAIL_SECONDS)
    },
    stop() {
      void context?.close()
      context = undefined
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
