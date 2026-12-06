/**
 * Reads a course aloud, block after block (a heading, a paragraph, an item
 * of a list), one sentence at a time: the next sentence is prepared while
 * the current one is heard. The voice and the audio output are ports,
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
import { sentences } from '../domain/speechText.ts'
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
}

export interface ReadAloud {
  readonly state: Readonly<Ref<PlaybackState>>
  /** true while the voice is being downloaded or prepared. */
  readonly loading: Readonly<Ref<boolean>>
  /** true when the last reading stopped on an error (no network for the voice, say). */
  readonly failed: Readonly<Ref<boolean>>
  start(blocks: readonly string[], voice: Voice, speed: number, from?: number): void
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
  onDownload(listener: (share: number) => void): void
}

export function createReadAloud({
  engine,
  output,
  maxSentenceLength,
}: ReadAloudOptions): ReadAloud {
  const state = ref<PlaybackState>(INITIAL_PLAYBACK)
  const loading = ref(false)
  const failed = ref(false)
  const blockListeners: Array<(index: number) => void> = []
  const downloadListeners: Array<(share: number) => void> = []
  let blocks: readonly string[] = []
  let voice: Voice | undefined
  let speed = 1
  /** Each new reading gets a new number: an older loop sees it and gives up. */
  let generation = 0
  let lastBlock = -1
  /** Moved on the bar during a pause: resuming reads from the new block. */
  let restartOnResume = false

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

  async function readFrom(index: number) {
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
        step({ type: 'stop' })
      }
      return
    }
    for (let block = index; mine === generation && block < blocks.length; block++) {
      if (block !== index) step({ type: 'ended' })
      const pieces = sentences(blocks[block] ?? '', maxSentenceLength)
      let upcoming = pieces[0] === undefined ? undefined : engine.speak(pieces[0], chosen, speed)
      for (let piece = 0; upcoming && mine === generation; piece++) {
        let speech: Speech
        try {
          speech = await upcoming
        } catch {
          if (mine === generation) {
            failed.value = true
            step({ type: 'stop' })
          }
          return
        }
        loading.value = false
        if (mine !== generation) return
        const following = pieces[piece + 1]
        upcoming = following === undefined ? undefined : engine.speak(following, chosen, speed)
        if ((await output.play(speech)) === 'stopped') return
      }
    }
    if (mine === generation) step({ type: 'stop' })
  }

  return {
    state,
    loading,
    failed,
    start(newBlocks, newVoice, newSpeed, from = 0) {
      restartOnResume = false
      blocks = newBlocks
      voice = newVoice
      speed = newSpeed
      failed.value = false
      step({ type: 'start', total: blocks.length, from })
      const current = state.value
      if (current.status === 'playing') void readFrom(current.index)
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
        void readFrom(current.index)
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
      step({ type: 'stop' })
    },
    change(newVoice, newSpeed) {
      restartOnResume = false
      voice = newVoice
      speed = newSpeed
      const current = state.value
      if (current.status === 'idle') return
      if (current.status === 'paused') step({ type: 'resume' })
      void readFrom(current.index)
    },
    onBlock(listener) {
      blockListeners.push(listener)
    },
    onDownload(listener) {
      downloadListeners.push(listener)
    },
  }
}
