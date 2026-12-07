/**
 * Reads a course aloud, block after block (a heading, a paragraph, an item
 * of a list), one sentence at a time: the next sentence is prepared while
 * the current one is heard, and the page is told which sentence it is. An
 * aside (a box « Facile à lire » with its own play button) interrupts the
 * course; when it ends, the course goes on from the sentence it left, or
 * stays paused if it was paused. A voice may have a timbre: computed faster
 * and played lower by the same factor, it sounds deeper and lasts as long. The voice and the audio output are ports,
 * replaced in tests: the voice is computed by Piper in a worker
 * (infrastructure/workerSpeechEngine.ts), the sound played by Web Audio.
 */
import { ref, type Ref } from 'vue'
import {
  INITIAL_PLAYBACK,
  playbackStep,
  type PlaybackEvent,
  type PlaybackState,
} from '../domain/playback.ts'
import { sentencePieces } from '../domain/speechText.ts'
import type { Voice } from '../domain/voice.ts'

export interface Speech {
  readonly samples: Float32Array
  readonly sampleRate: number
}

export interface SpeechEngine {
  /** Downloads and prepares the model of the voice; progress goes from 0 to 1. */
  load(voice: Voice, progress?: (share: number) => void): Promise<void>
  speak(text: string, voice: Voice, speed: number): Promise<Speech>
}

export interface AudioOutput {
  /** Resolves when the sound has been heard to the end, or was stopped. */
  play(speech: Speech): Promise<'ended' | 'stopped'>
  pause(): void
  resume(): void
  stop(): void
}

export interface ReadAloudOptions {
  readonly engine: SpeechEngine
  readonly output: AudioOutput
  /** Longest piece of text given to the voice at once, in characters. */
  readonly maxSentenceLength: number
  /** Silence between two sentences of a block, in seconds. */
  readonly sentencePause?: number
}

/** A block of text to read, and the silence after it (longer after a heading), in seconds. */
export interface ReadBlock {
  readonly text: string
  readonly pause: number
}

/** The sentence heard: its block, and where it sits in the (flattened) text of the block. */
export interface HeardSentence {
  readonly block: number
  readonly start: number
  readonly end: number
  /** true when the sentence belongs to an aside, not to the course. */
  readonly aside: boolean
}

export interface ReadAloud {
  readonly state: Readonly<Ref<PlaybackState>>
  /** true while an aside is read in place of the course. */
  readonly inAside: Readonly<Ref<boolean>>
  /** true while the voice is being downloaded or prepared. */
  readonly loading: Readonly<Ref<boolean>>
  /** true when the last reading stopped on an error (no network for the voice, say). */
  readonly failed: Readonly<Ref<boolean>>
  start(blocks: readonly ReadBlock[], voice: Voice, speed: number, from?: number): void
  /** Reads other blocks in place of the course, which then goes on where it was. */
  aside(blocks: readonly ReadBlock[], voice: Voice, speed: number): void
  pause(): void
  resume(): void
  next(): void
  previous(): void
  /** Moves to a block chosen on the progress bar; a pause stays a pause. */
  seek(index: number): void
  stop(): void
  /** Another voice or speed: the current block is read again with it. */
  change(voice: Voice, speed: number): void
  /** Called with the index of the block read, or -1 when the reading stops. */
  onBlock(listener: (index: number) => void): void
  onSentence(listener: (sentence: HeardSentence) => void): void
  onDownload(listener: (share: number) => void): void
}

interface SavedCourse {
  readonly blocks: readonly ReadBlock[]
  readonly state: PlaybackState
  readonly piece: number
}

export function createReadAloud({
  engine,
  output,
  maxSentenceLength,
  sentencePause = 0,
}: ReadAloudOptions): ReadAloud {
  const state = ref<PlaybackState>(INITIAL_PLAYBACK)
  const loading = ref(false)
  const failed = ref(false)
  const inAside = ref(false)
  const blockListeners: Array<(index: number) => void> = []
  const sentenceListeners: Array<(sentence: HeardSentence) => void> = []
  const downloadListeners: Array<(share: number) => void> = []
  let blocks: readonly ReadBlock[] = []
  let voice: Voice | undefined
  let speed = 1
  /** Each new reading gets a new number: an older loop sees it and gives up. */
  let generation = 0
  let lastBlock = -1
  /** The sentence of the current block being heard. */
  let piece = 0
  /** Moved on the bar during a pause: resuming reads from the new block (and sentence). */
  let restartOnResume = false
  /** The course left for an aside. */
  let saved: SavedCourse | undefined

  const announce = (index: number) => {
    if (index === lastBlock) return
    lastBlock = index
    for (const listener of blockListeners) listener(index)
  }

  function step(event: PlaybackEvent) {
    state.value = playbackStep(state.value, event)
    const current = state.value
    announce(current.status === 'idle' ? -1 : current.index)
  }

  /** Silence of `seconds`, at the rate of the voice heard. */
  function silence(seconds: number, heard: Speech): Speech {
    return {
      samples: new Float32Array(Math.round(seconds * heard.sampleRate)),
      sampleRate: heard.sampleRate,
    }
  }

  /** Synthesis then playback with the timbre of the voice. */
  async function speak(text: string, chosen: Voice): Promise<Speech> {
    const timbre = chosen.timbre ?? 1
    const speech = await engine.speak(text, chosen, speed / timbre)
    return timbre === 1
      ? speech
      : { samples: speech.samples, sampleRate: speech.sampleRate * timbre }
  }

  async function readFrom(index: number, fromPiece = 0) {
    const mine = ++generation
    output.stop()
    const chosen = voice
    if (!chosen) return
    try {
      loading.value = true
      await engine.load(chosen, (share) => downloadListeners.forEach((listener) => listener(share)))
    } catch {
      if (mine === generation) {
        failed.value = true
        loading.value = false
        end()
      }
      return
    }
    for (let block = index; mine === generation && block < blocks.length; block++) {
      if (block !== index) step({ type: 'ended' })
      const pieces = sentencePieces(blocks[block]?.text ?? '', maxSentenceLength)
      const first = block === index ? Math.min(fromPiece, Math.max(pieces.length - 1, 0)) : 0
      const say = (at: number) => {
        const next = pieces[at]
        return next === undefined ? undefined : speak(next.text, chosen)
      }
      let upcoming = say(first)
      for (let at = first; upcoming && mine === generation; at++) {
        let speech: Speech
        try {
          speech = await upcoming
        } catch {
          if (mine === generation) {
            failed.value = true
            end()
          }
          return
        }
        loading.value = false
        if (mine !== generation) return
        upcoming = say(at + 1)
        piece = at
        const heard = pieces[at]
        if (heard)
          for (const listener of sentenceListeners)
            listener({ block, start: heard.start, end: heard.end, aside: inAside.value })
        if ((await output.play(speech)) === 'stopped') return
        const rest = at + 1 < pieces.length ? sentencePause : (blocks[block]?.pause ?? 0)
        if (
          rest > 0 &&
          mine === generation &&
          (await output.play(silence(rest, speech))) === 'stopped'
        )
          return
      }
    }
    if (mine === generation) end()
  }

  /** The end of what was read: the course comes back after an aside. */
  function end() {
    const course = saved
    if (!inAside.value || !course) {
      step({ type: 'stop' })
      return
    }
    saved = undefined
    inAside.value = false
    blocks = course.blocks
    const before = course.state
    if (before.status === 'idle') {
      step({ type: 'stop' })
      return
    }
    lastBlock = -2
    step({ type: 'start', total: before.total, from: before.index })
    piece = course.piece
    if (before.status === 'paused') {
      step({ type: 'pause' })
      restartOnResume = true
    } else void readFrom(before.index, course.piece)
  }

  return {
    state,
    inAside,
    loading,
    failed,
    start(newBlocks, newVoice, newSpeed, from = 0) {
      restartOnResume = false
      saved = undefined
      inAside.value = false
      blocks = newBlocks
      voice = newVoice
      speed = newSpeed
      failed.value = false
      step({ type: 'start', total: blocks.length, from })
      const current = state.value
      if (current.status === 'playing') void readFrom(current.index)
    },
    aside(newBlocks, newVoice, newSpeed) {
      if (!inAside.value)
        saved = {
          blocks,
          state: state.value,
          piece,
        }
      inAside.value = true
      restartOnResume = false
      blocks = newBlocks
      voice = newVoice
      speed = newSpeed
      failed.value = false
      step({ type: 'start', total: blocks.length })
      const current = state.value
      if (current.status === 'playing') void readFrom(current.index)
      else end()
    },
    pause() {
      if (state.value.status !== 'playing') return
      output.pause()
      step({ type: 'pause' })
    },
    resume() {
      if (state.value.status !== 'paused') return
      step({ type: 'resume' })
      const current = state.value
      if (restartOnResume && current.status === 'playing') {
        restartOnResume = false
        void readFrom(current.index, piece)
      } else output.resume()
    },
    next() {
      step({ type: 'next' })
      const current = state.value
      if (current.status !== 'idle') void readFrom(current.index)
    },
    previous() {
      step({ type: 'previous' })
      const current = state.value
      if (current.status !== 'idle') void readFrom(current.index)
    },
    seek(index) {
      const paused = state.value.status === 'paused'
      step({ type: 'seek', index })
      const current = state.value
      if (current.status === 'idle') return
      piece = 0
      if (paused) {
        generation++
        output.stop()
        restartOnResume = true
      } else void readFrom(current.index)
    },
    stop() {
      restartOnResume = false
      generation++
      output.stop()
      loading.value = false
      saved = undefined
      inAside.value = false
      step({ type: 'stop' })
    },
    change(newVoice, newSpeed) {
      restartOnResume = false
      voice = newVoice
      speed = newSpeed
      const current = state.value
      if (current.status === 'idle') return
      if (current.status === 'paused') step({ type: 'resume' })
      void readFrom(current.index, piece)
    },
    onBlock(listener) {
      blockListeners.push(listener)
    },
    onSentence(listener) {
      sentenceListeners.push(listener)
    },
    onDownload(listener) {
      downloadListeners.push(listener)
    },
  }
}
