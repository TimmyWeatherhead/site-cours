/**
 * Computes the voice away from the page (the page stays smooth while a
 * sentence is prepared). Loads the engine once and one voice model at a
 * time; the files come from the site itself (voiceFiles.ts).
 */
import * as ort from 'onnxruntime-web/wasm'
import createPiperPhonemize from '@diffusionstudio/piper-wasm/build/piper_phonemize.js'
import {
  createPhonemizer,
  createPiperVoice,
  readPiperConfig,
  type OnnxRuntime,
  type Phonemize,
  type PhonemizerFactory,
  type PiperVoice,
} from './piperSynthesizer.ts'
import type { SpeechReply, SpeechRequest } from './speechProtocol.ts'
import { ENGINE_FILES } from './voiceFiles.ts'

let phonemizer: Promise<Phonemize> | undefined
let loaded: { modelUrl: string; voice: Promise<PiperVoice> } | undefined

const reply = (message: SpeechReply, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer)

/** Downloads a file, telling how much of it arrived. */
async function download(url: string, progress: (share: number) => void): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`${url} : ${response.status}`)
  const total = Number(response.headers.get('Content-Length') ?? 0)
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.length
    if (total > 0) progress(Math.min(received / total, 1))
  }
  const bytes = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}

async function loadVoice(request: Extract<SpeechRequest, { type: 'load' }>): Promise<PiperVoice> {
  ort.env.wasm.numThreads = 1
  // Built site: the WebAssembly of ONNX Runtime is an asset of the build, found
  // by the runtime itself. Dev server: served from node_modules (speechEngineFiles.ts).
  if (import.meta.env.DEV)
    ort.env.wasm.wasmPaths = { wasm: `${request.engineUrl}${ENGINE_FILES.onnxWasm}` }
  phonemizer ??= createPhonemizer(
    createPiperPhonemize as unknown as PhonemizerFactory,
    (file) =>
      file.endsWith('.data')
        ? `${request.engineUrl}${ENGINE_FILES.phonemizerData}`
        : `${request.engineUrl}${ENGINE_FILES.phonemizerWasm}`,
    request.phonemizerRunsPerLoad,
  )
  const [config, model] = await Promise.all([
    fetch(request.configUrl).then((response) => response.json() as Promise<unknown>),
    download(request.modelUrl, (share) => reply({ id: request.id, type: 'progress', share })),
  ])
  return createPiperVoice(
    ort as unknown as OnnxRuntime,
    model,
    readPiperConfig(config),
    await phonemizer,
  )
}

self.addEventListener('message', async (event: MessageEvent<SpeechRequest>) => {
  const request = event.data
  try {
    if (request.type === 'load') {
      if (loaded?.modelUrl !== request.modelUrl)
        loaded = { modelUrl: request.modelUrl, voice: loadVoice(request) }
      await loaded.voice
      reply({ id: request.id, type: 'loaded' })
      return
    }
    if (!loaded) throw new Error('Aucune voix chargée.')
    const voice = await loaded.voice
    const speech = await voice.speak(request.text, {
      speed: request.speed,
      ...(request.speaker ? { speaker: request.speaker } : {}),
    })
    reply({ id: request.id, type: 'spoken', ...speech }, [speech.samples.buffer])
  } catch (error) {
    if (request.type === 'load') loaded = undefined
    reply({
      id: request.id,
      type: 'failed',
      error: error instanceof Error ? error.message : String(error),
    })
  }
})
