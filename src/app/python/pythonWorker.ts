/**
 * Runs the Python of a course block (point 6) away from the page, with
 * Pyodide (CPython compiled to WebAssembly) copied into the site under
 * `pyodide/` at build time: no other site is contacted. Loaded at the first
 * « Exécuter » only. The blocks of one course share their names (session).
 */
import type { PyodideInterface } from 'pyodide'
import type { PythonRequest, PythonResult } from './pythonProtocol.ts'

let python: Promise<PyodideInterface> | undefined
let names: ReturnType<PyodideInterface['globals']['get']> | undefined
let currentSession: string | undefined

function loadPython(indexURL: string): Promise<PyodideInterface> {
  python ??= import(/* @vite-ignore */ `${indexURL}pyodide.mjs`).then(
    (module: { loadPyodide: (options: { indexURL: string }) => Promise<PyodideInterface> }) =>
      module.loadPyodide({ indexURL }),
  )
  return python
}

self.addEventListener('message', async (event: MessageEvent<PythonRequest>) => {
  const { id, code, indexURL, session } = event.data
  const output: string[] = []
  let result: PythonResult
  try {
    const pyodide = await loadPython(indexURL)
    pyodide.setStdout({ batched: (line) => output.push(line) })
    pyodide.setStderr({ batched: (line) => output.push(line) })
    // input() has nobody to answer it: it ends with an error, explained below.
    pyodide.setStdin({ error: true })
    if (session !== currentSession || !names) {
      names?.destroy()
      names = pyodide.globals.get('dict')()
      names.set('__name__', '__main__')
      currentSession = session
    }
    try {
      await pyodide.runPythonAsync(code, { globals: names, filename: '<cours>' })
      result = { id, ok: true, output: output.join('\n') }
    } catch (error) {
      result = { id, ok: false, output: output.join('\n'), error: courseTraceback(error) }
    }
  } catch {
    result = { id, ok: false, output: '', error: null, unavailable: true }
  }
  self.postMessage(result)
})

const NO_INPUT = 'OSError: [Errno 29] I/O error'
const NO_INPUT_NOTE =
  'input() ne peut pas être utilisé ici : remplace-le par une valeur écrite dans le code.'

/** The traceback of the error, without the frames of Pyodide itself. */
function courseTraceback(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error)
  const traceback = withoutPyodideFrames(text)
  return traceback.endsWith(NO_INPUT) ? `${traceback}\n${NO_INPUT_NOTE}` : traceback
}

function withoutPyodideFrames(text: string): string {
  const lines = text.trimEnd().split('\n')
  const first = lines.findIndex((line) => line.includes('File "<cours>"'))
  return first < 0
    ? (lines.at(-1) ?? text)
    : ['Traceback (most recent call last):', ...lines.slice(first)].join('\n')
}
