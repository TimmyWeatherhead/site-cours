/**
 * Where the site serves the voices: the models under `voix/` (downloaded
 * from the pinned revision at each publication by tools/voices.ts), and
 * eSpeak NG (piper_phonemize) under `voix/moteur/`, copied from node_modules
 * at build time (ONNX Runtime Web is part of the build): reading aloud
 * contacts no other site, and works offline once a voice was heard.
 */
export const VOICES_FOLDER = 'voix'
export const ENGINE_FOLDER = `${VOICES_FOLDER}/moteur`
export const ENGINE_FILES = {
  onnxWasm: 'ort-wasm-simd-threaded.wasm',
  phonemizerWasm: 'piper_phonemize.wasm',
  phonemizerData: 'piper_phonemize.data',
} as const

/** Name of the model file of a voice model, and of its configuration. */
export const modelFile = (modelId: string) => `${modelId}.onnx`
export const modelConfigFile = (modelId: string) => `${modelId}.onnx.json`
