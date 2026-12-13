/**
 * Starts the Python worker so that it keeps the security policy of the page
 * (asked by Timmy on 2026-12-13). A worker started from a file of the site
 * gets the policy of that file, and GitHub Pages sends none; a worker
 * started from a blob: address inherits the policy of the page that makes
 * it (CSP 3, « local scheme »). So the worker is a tiny blob module that
 * imports the built pythonWorker.ts: then `script-src 'self'` refuses any
 * import from another site, and `connect-src 'self'` any request, even
 * from a Python block that would get round the import guard.
 */
import workerUrl from '../pythonWorker.ts?worker&url'
import type { PythonWorker } from '../runPython.ts'

/** The source of the blob module: one import of the worker, by its full address. */
export function workerBootstrap(workerAddress: string): string {
  return `import ${JSON.stringify(workerAddress)}\n`
}

export function startPythonWorker(
  pageAddress: string = location.href,
  address: string = workerUrl,
): PythonWorker {
  const blob = new Blob([workerBootstrap(new URL(address, pageAddress).href)], {
    type: 'text/javascript',
  })
  const blobAddress = URL.createObjectURL(blob)
  const worker = new Worker(blobAddress, { type: 'module' })
  // The worker has read its source; the address is no longer needed.
  URL.revokeObjectURL(blobAddress)
  return worker
}
