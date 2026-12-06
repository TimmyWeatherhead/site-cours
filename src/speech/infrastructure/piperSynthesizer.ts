/**
 * A Piper voice: eSpeak NG (compiled to WebAssembly, piper_phonemize) turns
 * a sentence into phonemes, the table of the voice turns them into numbers,
 * and the model (ONNX, run by ONNX Runtime Web) turns the numbers into sound.
 * The runtime and the phonemizer are given, so the same code runs in the
 * worker of the site and in Node for the checks of tools/voices.ts.
 */
import { phonemeIds, type PhonemeIdMap } from '../domain/phonemes.ts'

export interface PiperConfig {
  readonly sampleRate: number
  /** eSpeak NG language, "fr" for French. */
  readonly language: string
  readonly noiseScale: number
  readonly lengthScale: number
  readonly noiseWidth: number
  readonly phonemes: PhonemeIdMap
  /** Reader name → number, for a model of several readers. */
  readonly speakers: Readonly<Record<string, number>>
}

type Fields = Record<string, unknown>
const fields = (value: unknown): Fields =>
  typeof value === 'object' && value !== null ? (value as Fields) : {}

export function readPiperConfig(json: unknown): PiperConfig {
  const root = fields(json)
  const inference = fields(root.inference)
  const phonemes = root.phoneme_id_map
  const sampleRate = fields(root.audio).sample_rate
  if (typeof phonemes !== 'object' || phonemes === null || typeof sampleRate !== 'number')
    throw new Error('Configuration de voix Piper incomplète (phoneme_id_map, audio.sample_rate).')
  return {
    sampleRate,
    language: String(fields(root.espeak).voice ?? 'fr'),
    noiseScale: Number(inference.noise_scale ?? 0.667),
    lengthScale: Number(inference.length_scale ?? 1),
    noiseWidth: Number(inference.noise_w ?? 0.8),
    phonemes: phonemes as PhonemeIdMap,
    speakers: fields(root.speaker_id_map) as Record<string, number>,
  }
}

/** The part of the Emscripten module of piper_phonemize used here. */
export interface PhonemizerModule {
  callMain(args: string[]): void
}
export interface PhonemizerOptions {
  print?: (text: string) => void
  printErr?: (text: string) => void
  locateFile?: (file: string) => string
  noExitRuntime?: boolean
}
export type PhonemizerFactory = (options: PhonemizerOptions) => Promise<PhonemizerModule>
export type Phonemize = (text: string, language: string) => Promise<string[]>

/** Where eSpeak NG keeps its data inside the module (piper_phonemize.data). */
const ESPEAK_DATA = '/espeak-ng-data'

/**
 * Loads eSpeak NG once; each call then phonemizes one text. The module does
 * not free everything between two runs and breaks after about a hundred
 * texts ("null function or function signature mismatch" in Node; in a
 * browser, the page crashes): it is loaded again after `runsPerLoad` texts
 * (config/voices.json, "phonemizerRunsPerLoad"), and after a run that breaks,
 * the text being tried once more. A fresh module that breaks too is a real
 * error.
 */
export async function createPhonemizer(
  factory: PhonemizerFactory,
  locateFile: (file: string) => string,
  runsPerLoad = Number.POSITIVE_INFINITY,
): Promise<Phonemize> {
  let printed = ''
  const load = () =>
    factory({
      print: (text) => (printed = text),
      printErr: () => {},
      locateFile,
      noExitRuntime: true,
    })
  let module = await load()
  const run = (text: string, language: string) => {
    printed = ''
    module.callMain([
      '-l',
      language,
      '--input',
      JSON.stringify([{ text }]),
      '--espeak_data',
      ESPEAK_DATA,
    ])
    const result = fields(printed ? JSON.parse(printed) : {})
    return Array.isArray(result.phonemes) ? result.phonemes.map(String) : []
  }
  let runs = 0
  return async (text, language) => {
    if (runs >= runsPerLoad) {
      module = await load()
      runs = 0
    }
    runs++
    try {
      return run(text, language)
    } catch {
      module = await load()
      return run(text, language)
    }
  }
}

/** The part of ONNX Runtime Web used here. */
export interface OnnxRuntime {
  Tensor: new (
    type: 'int64' | 'float32',
    data: BigInt64Array | Float32Array,
    dims?: readonly number[],
  ) => unknown
  InferenceSession: {
    create(
      model: Uint8Array,
      options?: Record<string, unknown>,
    ): Promise<{
      run(feeds: Record<string, unknown>): Promise<Record<string, { data: unknown }>>
    }>
  }
}

export interface SpeakOptions {
  readonly speaker?: string
  /** 1 is the natural pace of the voice, 2 twice as fast. */
  readonly speed: number
}

export interface PiperVoice {
  speak(text: string, options: SpeakOptions): Promise<{ samples: Float32Array; sampleRate: number }>
}

const SESSION_OPTIONS = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }

export async function createPiperVoice(
  runtime: OnnxRuntime,
  model: Uint8Array,
  config: PiperConfig,
  phonemize: Phonemize,
): Promise<PiperVoice> {
  const session = await runtime.InferenceSession.create(model, SESSION_OPTIONS)
  const multiSpeaker = Object.keys(config.speakers).length > 0
  return {
    async speak(text, { speaker, speed }) {
      const ids = phonemeIds(await phonemize(text, config.language), config.phonemes)
      // Only start, pad and end: nothing to say.
      if (ids.length <= 3) return { samples: new Float32Array(), sampleRate: config.sampleRate }
      const feeds: Record<string, unknown> = {
        input: new runtime.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
        input_lengths: new runtime.Tensor('int64', BigInt64Array.from([BigInt(ids.length)])),
        scales: new runtime.Tensor(
          'float32',
          Float32Array.from([config.noiseScale, config.lengthScale / speed, config.noiseWidth]),
        ),
      }
      if (multiSpeaker) {
        const number = config.speakers[speaker ?? '']
        if (number === undefined && speaker !== undefined)
          throw new Error(`Lecteur « ${speaker} » absent de ce modèle.`)
        feeds.sid = new runtime.Tensor('int64', BigInt64Array.from([BigInt(number ?? 0)]))
      }
      const { output } = await session.run(feeds)
      return {
        samples: Float32Array.from(output?.data as Float32Array),
        sampleRate: config.sampleRate,
      }
    },
  }
}
