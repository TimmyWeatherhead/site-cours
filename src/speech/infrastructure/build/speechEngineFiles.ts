/**
 * Serves and copies the speech engine with the site, under `voix/moteur/`
 * (voiceFiles.ts): eSpeak NG (piper_phonemize) with its data, and on the dev
 * server only, the WebAssembly of ONNX Runtime Web (the build emits it as an
 * asset of its own). In development, the voice models are served from LOCAL_VOICES, filled
 * by `npm run voices -- fetch voix-local` (the folder is not committed).
 */
import { createReadStream, existsSync } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, resolve } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'
import { ENGINE_FILES, ENGINE_FOLDER, VOICES_FOLDER } from '../voiceFiles.ts'

export const LOCAL_VOICES = 'voix-local'

const require = createRequire(import.meta.url)
const SOURCES: Record<string, string> = {
  [ENGINE_FILES.onnxWasm]: `onnxruntime-web/${ENGINE_FILES.onnxWasm}`,
  [ENGINE_FILES.phonemizerWasm]: `@diffusionstudio/piper-wasm/build/${ENGINE_FILES.phonemizerWasm}`,
  [ENGINE_FILES.phonemizerData]: `@diffusionstudio/piper-wasm/build/${ENGINE_FILES.phonemizerData}`,
}
const TYPES: Record<string, string> = {
  wasm: 'application/wasm',
  data: 'application/octet-stream',
  onnx: 'application/octet-stream',
  json: 'application/json',
}

/** Path on disk of a file of the engine. */
export function engineSource(name: string): string | undefined {
  const module = SOURCES[name]
  return module ? require.resolve(module) : undefined
}

export function speechEngineFiles(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'speech-engine-files',
    configResolved(resolved) {
      config = resolved
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0] ?? ''
        const enginePrefix = `${config.base}${ENGINE_FOLDER}/`
        const voicePrefix = `${config.base}${VOICES_FOLDER}/`
        const file = path.startsWith(enginePrefix)
          ? engineSource(path.slice(enginePrefix.length))
          : path.startsWith(voicePrefix)
            ? resolve(LOCAL_VOICES, basename(path))
            : undefined
        if (!file || !existsSync(file)) return next()
        response.setHeader(
          'Content-Type',
          TYPES[file.split('.').pop() ?? ''] ?? 'application/octet-stream',
        )
        createReadStream(file).pipe(response)
      })
    },
    async writeBundle() {
      const target = resolve(config.root, config.build.outDir, ENGINE_FOLDER)
      await mkdir(target, { recursive: true })
      // ONNX Runtime's own WebAssembly is already an asset of the build (speechWorker.ts).
      for (const name of [ENGINE_FILES.phonemizerWasm, ENGINE_FILES.phonemizerData])
        await copyFile(engineSource(name)!, resolve(target, name))
    },
  }
}
