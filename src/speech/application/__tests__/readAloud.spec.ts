import { describe, expect, it, vi } from 'vitest'
import { createReadAloud, type AudioOutput, type SpeechEngine } from '../readAloud.ts'
import type { Voice } from '../../domain/voice.ts'

const VOICE: Voice = { id: 'lea', label: 'Léa', gender: 'femme', model: 'm', speaker: '1' }
const OTHER: Voice = { id: 'paul', label: 'Paul', gender: 'homme', model: 'm', speaker: '2' }

/** An engine that "speaks" a sentence as its own length in samples, and remembers what it read. */
function fakeEngine() {
  const spoken: string[] = []
  const engine: SpeechEngine = {
    load: vi.fn<SpeechEngine['load']>(async () => {}),
    speak: vi.fn<SpeechEngine['speak']>(async (text: string) => {
      spoken.push(text)
      return { samples: new Float32Array(text.length), sampleRate: 16_000 }
    }),
  }
  return { engine, spoken }
}

/** An output where each sound ends when the test says so. */
function fakeOutput() {
  const endings: Array<(how: 'ended' | 'stopped') => void> = []
  const output: AudioOutput = {
    play: vi.fn<AudioOutput['play']>(
      () => new Promise<'ended' | 'stopped'>((resolve) => endings.push(resolve)),
    ),
    pause: vi.fn<AudioOutput['pause']>(),
    resume: vi.fn<AudioOutput['resume']>(),
    stop: vi.fn<AudioOutput['stop']>(() => endings.splice(0).forEach((end) => end('stopped'))),
  }
  const finishCurrent = async () => {
    endings.shift()?.('ended')
    await flush()
  }
  return { output, finishCurrent }
}

/** Blocks with no silence after them. */
const blocks = (...texts: string[]) => texts.map((text) => ({ text, pause: 0 }))

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createReadAloud', () => {
  it('reads the blocks one sentence at a time, in order, then stops', async () => {
    const { engine, spoken } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    const seen: number[] = []
    reader.onBlock((index) => seen.push(index))
    reader.start(blocks('Un. Deux.', 'Trois.'), VOICE, 1)
    await flush()
    expect(reader.state.value).toEqual({ status: 'playing', index: 0, total: 2 })
    await finishCurrent()
    await finishCurrent()
    expect(reader.state.value.status === 'playing' && reader.state.value.index).toBe(1)
    await finishCurrent()
    expect(spoken).toEqual(['Un.', 'Deux.', 'Trois.'])
    expect(reader.state.value).toEqual({ status: 'idle' })
    expect(seen).toEqual([0, 1, -1])
  })

  it('loads the voice before reading, and says how far the download is', async () => {
    const { engine } = fakeEngine()
    engine.load = vi.fn<SpeechEngine['load']>(async (_voice, progress) => progress?.(0.5))
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    const progress: number[] = []
    reader.onDownload((share) => progress.push(share))
    reader.start(blocks('Un.'), VOICE, 1)
    await flush()
    expect(engine.load).toHaveBeenCalledWith(VOICE, expect.any(Function))
    expect(progress).toContain(0.5)
  })

  it('pauses and resumes the sound being played', async () => {
    const { engine } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.'), VOICE, 1)
    await flush()
    reader.pause()
    expect(output.pause).toHaveBeenCalled()
    expect(reader.state.value.status).toBe('paused')
    reader.resume()
    expect(output.resume).toHaveBeenCalled()
    expect(reader.state.value.status).toBe('playing')
  })

  it('jumps to the next block at once, without playing the rest of the current one', async () => {
    const { engine, spoken } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un. Deux.', 'Trois.'), VOICE, 1)
    await flush()
    reader.next()
    await flush()
    await finishCurrent()
    // Each fake sound is as long as its sentence: « Un. » (3), then « Trois. » (6).
    const heard = vi.mocked(output.play).mock.calls.map(([speech]) => speech.samples.length)
    expect(heard).toEqual([3, 6])
    expect(spoken).toContain('Trois.')
  })

  it('moves to the block chosen on the bar and reads from there', async () => {
    const { engine, spoken } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.', 'Deux.', 'Trois.'), VOICE, 1)
    await flush()
    reader.seek(2)
    await flush()
    expect(reader.state.value).toEqual({ status: 'playing', index: 2, total: 3 })
    expect(spoken[spoken.length - 1]).toBe('Trois.')
  })

  it('stays paused after moving on the bar, and reads from there when resumed', async () => {
    const { engine, spoken } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.', 'Deux.', 'Trois.'), VOICE, 1)
    await flush()
    reader.pause()
    reader.seek(1)
    await flush()
    expect(reader.state.value).toEqual({ status: 'paused', index: 1, total: 3 })
    expect(spoken).not.toContain('Deux.')
    reader.resume()
    await flush()
    expect(spoken[spoken.length - 1]).toBe('Deux.')
  })

  it('reads the current block again with another voice or speed', async () => {
    const { engine } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.', 'Deux.'), VOICE, 1)
    await flush()
    reader.change(OTHER, 1.25)
    await flush()
    expect(engine.speak).toHaveBeenLastCalledWith('Un.', OTHER, 1.25)
  })

  it('stops the sound and forgets the course', async () => {
    const { engine } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.'), VOICE, 1)
    await flush()
    reader.stop()
    expect(output.stop).toHaveBeenCalled()
    expect(reader.state.value).toEqual({ status: 'idle' })
  })

  it('stops and reports an error when the voice cannot be loaded', async () => {
    const { engine } = fakeEngine()
    engine.load = vi.fn<SpeechEngine['load']>(async () => {
      throw new Error('offline')
    })
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.'), VOICE, 1)
    await flush()
    expect(reader.state.value).toEqual({ status: 'idle' })
    expect(reader.failed.value).toBe(true)
  })

  it('says which sentence of which block is heard, by its place in the text', async () => {
    const { engine } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    const heard: unknown[] = []
    reader.onSentence((sentence) => heard.push(sentence))
    reader.start(blocks('Un. Deux.'), VOICE, 1)
    await flush()
    await finishCurrent()
    expect(heard).toEqual([
      { block: 0, start: 0, end: 3, aside: false },
      { block: 0, start: 4, end: 9, aside: false },
    ])
  })

  it('reads an aside (an easy-to-read box), then takes the course back at the sentence it left', async () => {
    const { engine, spoken } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un. Deux.', 'Trois.'), VOICE, 1)
    await flush()
    await finishCurrent()
    reader.aside(blocks('Facile.'), VOICE, 1)
    await flush()
    expect(reader.inAside.value).toBe(true)
    expect(reader.state.value).toEqual({ status: 'playing', index: 0, total: 1 })
    await finishCurrent()
    expect(reader.inAside.value).toBe(false)
    expect(reader.state.value).toEqual({ status: 'playing', index: 0, total: 2 })
    await finishCurrent()
    await finishCurrent()
    expect(spoken).toEqual(['Un.', 'Deux.', 'Facile.', 'Deux.', 'Trois.'])
  })

  it('leaves a paused course paused after an aside, ready to go on from the same sentence', async () => {
    const { engine, spoken } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un. Deux.'), VOICE, 1)
    await flush()
    await finishCurrent()
    reader.pause()
    reader.aside(blocks('Facile.'), VOICE, 1)
    await flush()
    await finishCurrent()
    expect(reader.state.value).toEqual({ status: 'paused', index: 0, total: 1 })
    reader.resume()
    await flush()
    expect(spoken).toEqual(['Un.', 'Deux.', 'Facile.', 'Deux.'])
  })

  it('reads an aside alone when no course is being read, then stops', async () => {
    const { engine } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.aside(blocks('Facile.'), VOICE, 1)
    await flush()
    await finishCurrent()
    expect(reader.state.value).toEqual({ status: 'idle' })
    expect(reader.inAside.value).toBe(false)
  })

  it('gives a voice its timbre: computed faster, played lower, so it lasts as long', async () => {
    const { engine } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.'), { ...OTHER, timbre: 0.8 }, 1)
    await flush()
    expect(engine.speak).toHaveBeenCalledWith('Un.', expect.objectContaining({ id: 'paul' }), 1.25)
    expect(output.play).toHaveBeenCalledWith(expect.objectContaining({ sampleRate: 12_800 }))
  })

  it('stops everything, the course left for an aside included', async () => {
    const { engine } = fakeEngine()
    const { output } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400 })
    reader.start(blocks('Un.'), VOICE, 1)
    await flush()
    reader.aside(blocks('Facile.'), VOICE, 1)
    await flush()
    reader.stop()
    expect(reader.state.value).toEqual({ status: 'idle' })
    expect(reader.inAside.value).toBe(false)
  })

  it('leaves a silence between two sentences and a longer one after a block', async () => {
    const { engine } = fakeEngine()
    const { output, finishCurrent } = fakeOutput()
    const reader = createReadAloud({ engine, output, maxSentenceLength: 400, sentencePause: 0.25 })
    reader.start(
      [
        { text: 'Un. Deux.', pause: 0.5 },
        { text: 'Trois.', pause: 0 },
      ],
      VOICE,
      1,
    )
    await flush()
    for (let step = 0; step < 5; step++) await finishCurrent()
    const played = vi.mocked(output.play).mock.calls.map(([speech]) => speech.samples.length)
    // « Un. » (3 samples), 0,25 s, « Deux. », 0,5 s, « Trois. »: the voice speaks at 16 000 samples a second.
    expect(played).toEqual([3, 4000, 5, 8000, 6])
  })
})
