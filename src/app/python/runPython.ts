/**
 * Runs Python code in a worker (pythonWorker.ts), one program at a time. A
 * program still running after RUN_LIMIT_MS (an endless loop, say) is
 * stopped by ending the worker; the next run starts a new one.
 */
import { startPythonWorker } from './infrastructure/pythonWorkerStart.ts'
import type { PythonRequest, PythonResult } from './pythonProtocol.ts'

export const RUN_LIMIT_MS = 10_000
/** Folder of the copy of Pyodide in the site (see infrastructure/build/pyodideFiles.ts). */
export const PYODIDE_FOLDER = 'pyodide'

export type RunOutcome =
  | { readonly kind: 'done'; readonly output: string }
  | { readonly kind: 'error'; readonly output: string; readonly error: string }
  | { readonly kind: 'timeout'; readonly output: string }
  | { readonly kind: 'unavailable' }

/** The part of a Worker used here, replaced in tests. */
export interface PythonWorker {
  postMessage(message: PythonRequest): void
  addEventListener(type: 'message', listener: (event: MessageEvent<PythonResult>) => void): void
  terminate(): void
}

export function createPythonRunner(
  siteBase: string,
  createWorker: () => PythonWorker = startPythonWorker,
  limitMs: number = RUN_LIMIT_MS,
) {
  let worker: PythonWorker | undefined
  let nextId = 0
  /** Whether Python has been loaded once already (the first run is slower). */
  let loaded = false

  return {
    get loaded() {
      return loaded
    },
    run(code: string, session: string): Promise<RunOutcome> {
      const current = (worker ??= createWorker())
      const id = ++nextId
      // The first run downloads Python: it gets more time.
      const limit = loaded ? limitMs : limitMs * 6
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          current.terminate()
          if (worker === current) worker = undefined
          resolve({ kind: 'timeout', output: '' })
        }, limit)
        current.addEventListener('message', ({ data }) => {
          if (data.id !== id) return
          clearTimeout(timer)
          if (data.unavailable) {
            current.terminate()
            if (worker === current) worker = undefined
            resolve({ kind: 'unavailable' })
            return
          }
          loaded = true
          resolve(
            data.ok
              ? { kind: 'done', output: data.output }
              : { kind: 'error', output: data.output, error: data.error ?? '' },
          )
        })
        current.postMessage({ id, code, session, indexURL: `${siteBase}${PYODIDE_FOLDER}/` })
      })
    },
  }
}

export type PythonRunner = ReturnType<typeof createPythonRunner>

let shared: PythonRunner | undefined

/** One runner for the whole visit: Python is loaded once, whatever the course. */
export function sharedPythonRunner(siteBase: string): PythonRunner {
  shared ??= createPythonRunner(siteBase)
  return shared
}

/** True until a first program has run (Python is then downloaded). */
export function pythonNotLoadedYet(): boolean {
  return !(shared?.loaded ?? false)
}
