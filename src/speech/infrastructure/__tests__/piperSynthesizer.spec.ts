import { describe, expect, it, vi } from 'vitest'
import {
  createPhonemizer,
  createPiperVoice,
  readPiperConfig,
  type OnnxRuntime,
  type PhonemizerFactory,
} from '../piperSynthesizer.ts'

const CONFIG = {
  audio: { sample_rate: 22050 },
  espeak: { voice: 'fr' },
  inference: { noise_scale: 0.333, length_scale: 1, noise_w: 0.333 },
  phoneme_id_map: { _: [0], '^': [1], $: [2], a: [14], b: [15] },
  speaker_id_map: { '1840': 0, '123': 2 },
}

/** A phonemizer that prints, for each call, the phonemes of the text as single letters. */
const factory: PhonemizerFactory = async (module) => ({
  callMain(args: string[]) {
    const input = JSON.parse(args[args.indexOf('--input') + 1] ?? '[]') as Array<{ text: string }>
    module.print?.(JSON.stringify({ phonemes: [...(input[0]?.text ?? '')], phoneme_ids: [] }))
  },
})

class FakeTensor {
  readonly type: string
  readonly data: unknown
  readonly dims?: readonly number[]
  constructor(type: string, data: unknown, dims?: readonly number[]) {
    this.type = type
    this.data = data
    if (dims) this.dims = dims
  }
}

function fakeRuntime() {
  const run = vi.fn<(feeds: Record<string, unknown>) => Promise<Record<string, { data: unknown }>>>(
    async () => ({ output: { data: new Float32Array([0.1, 0.2]) } }),
  )
  const runtime: OnnxRuntime = {
    Tensor: FakeTensor,
    InferenceSession: {
      create: vi.fn<OnnxRuntime['InferenceSession']['create']>(async () => ({ run })),
    },
  }
  return { runtime, run }
}

describe('readPiperConfig', () => {
  it('reads what the voice needs to speak', () => {
    const config = readPiperConfig(CONFIG)
    expect(config.sampleRate).toBe(22050)
    expect(config.language).toBe('fr')
    expect(config.speakers).toEqual({ '1840': 0, '123': 2 })
  })

  it('refuses a configuration without phoneme table', () => {
    expect(() => readPiperConfig({ ...CONFIG, phoneme_id_map: undefined })).toThrow(
      'phoneme_id_map',
    )
  })
})

describe('createPhonemizer', () => {
  it('returns the phonemes printed by eSpeak NG for one text', async () => {
    const phonemize = await createPhonemizer(factory, (file) => file)
    expect(phonemize('ab', 'fr')).toEqual(['a', 'b'])
    expect(phonemize('ba', 'fr')).toEqual(['b', 'a'])
  })
})

describe('createPiperVoice', () => {
  it('feeds the phoneme ids, the speed and the reader to the model', async () => {
    const { runtime, run } = fakeRuntime()
    const phonemize = await createPhonemizer(factory, (file) => file)
    const voice = await createPiperVoice(
      runtime,
      new Uint8Array(),
      readPiperConfig(CONFIG),
      phonemize,
    )
    const speech = await voice.speak('ab', { speaker: '123', speed: 2 })
    expect(speech.sampleRate).toBe(22050)
    expect([...speech.samples]).toEqual([0.1, 0.2].map(Math.fround))
    const feeds = run.mock.calls[0]?.[0] as Record<string, FakeTensor>
    expect(feeds.input?.data).toEqual(BigInt64Array.from([1n, 0n, 14n, 0n, 15n, 0n, 2n]))
    expect(feeds.input?.dims).toEqual([1, 7])
    expect(feeds.input_lengths?.data).toEqual(BigInt64Array.from([7n]))
    // Twice as fast: each sound lasts half as long.
    expect(Array.from((feeds.scales?.data ?? []) as Float32Array)).toEqual(
      [0.333, 0.5, 0.333].map(Math.fround),
    )
    expect(feeds.sid?.data).toEqual(BigInt64Array.from([2n]))
  })

  it('refuses a reader the model does not have', async () => {
    const { runtime } = fakeRuntime()
    const phonemize = await createPhonemizer(factory, (file) => file)
    const voice = await createPiperVoice(
      runtime,
      new Uint8Array(),
      readPiperConfig(CONFIG),
      phonemize,
    )
    await expect(voice.speak('ab', { speaker: '999', speed: 1 })).rejects.toThrow('999')
  })

  it('gives silence for a text without any sound', async () => {
    const { runtime, run } = fakeRuntime()
    const phonemize = await createPhonemizer(factory, (file) => file)
    const voice = await createPiperVoice(
      runtime,
      new Uint8Array(),
      readPiperConfig(CONFIG),
      phonemize,
    )
    const speech = await voice.speak('?!', { speed: 1 })
    expect(speech.samples.length).toBe(0)
    expect(run).not.toHaveBeenCalled()
  })
})
