/**
 * The Piper voices in Node, for the checks of tools/voices.ts: the same code
 * as in the browser (piperSynthesizer.ts), with ONNX Runtime Web and eSpeak
 * NG read from node_modules.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import * as ort from 'onnxruntime-web/wasm'
import {
  createPhonemizer,
  createPiperVoice,
  readPiperConfig,
  type OnnxRuntime,
  type Phonemize,
  type PhonemizerFactory,
  type PiperVoice,
} from '../piperSynthesizer.ts'
import { ENGINE_FILES } from '../voiceFiles.ts'

const require = createRequire(import.meta.url)
const PHONEMIZER = '@diffusionstudio/piper-wasm/build/piper_phonemize.js'

let phonemizer: Promise<Phonemize> | undefined

function nodePhonemizer(runsPerLoad: number): Promise<Phonemize> {
  const script = require.resolve(PHONEMIZER)
  phonemizer ??= createPhonemizer(
    require(script) as PhonemizerFactory,
    (file) => join(dirname(script), file),
    runsPerLoad,
  )
  return phonemizer
}

function nodeRuntime(): OnnxRuntime {
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary ??= readFileSync(
    require.resolve(`onnxruntime-web/${ENGINE_FILES.onnxWasm}`),
  )
  return ort as unknown as OnnxRuntime
}

export async function loadNodeVoice(
  model: Uint8Array,
  configJson: unknown,
  phonemizerRunsPerLoad = Number.POSITIVE_INFINITY,
): Promise<PiperVoice> {
  return createPiperVoice(
    nodeRuntime(),
    model,
    readPiperConfig(configJson),
    await nodePhonemizer(phonemizerRunsPerLoad),
  )
}
