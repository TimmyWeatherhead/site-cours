/**
 * Serves and copies Pyodide (point 6) with the site, under `pyodide/`, so
 * that running the Python of a course contacts no other site and works
 * offline once loaded. Only the files needed to start Python are copied
 * (the standard library included); no extra package is shipped.
 */
import { createReadStream } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'

export const PYODIDE_FOLDER = 'pyodide'
export const PYODIDE_FILES = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
] as const

const TYPES: Record<string, string> = {
  mjs: 'text/javascript',
  wasm: 'application/wasm',
  zip: 'application/zip',
  json: 'application/json',
}

export function pyodideFiles(source = 'node_modules/pyodide'): Plugin {
  let config: ResolvedConfig
  return {
    name: 'pyodide-files',
    configResolved(resolved) {
      config = resolved
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const prefix = `${config.base}${PYODIDE_FOLDER}/`
        const name = request.url?.split('?')[0]?.slice(prefix.length)
        if (!request.url?.startsWith(prefix) || !PYODIDE_FILES.some((file) => file === name)) {
          return next()
        }
        response.setHeader(
          'Content-Type',
          TYPES[name!.split('.').pop()!] ?? 'application/octet-stream',
        )
        createReadStream(resolve(source, name!)).pipe(response)
      })
    },
    async writeBundle() {
      const target = resolve(config.root, config.build.outDir, PYODIDE_FOLDER)
      await mkdir(target, { recursive: true })
      for (const file of PYODIDE_FILES) await copyFile(resolve(source, file), resolve(target, file))
    },
  }
}
