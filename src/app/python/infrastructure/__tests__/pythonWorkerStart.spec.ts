import { afterEach, describe, expect, it, vi } from 'vitest'
import { startPythonWorker, workerBootstrap } from '../pythonWorkerStart.ts'

describe('workerBootstrap', () => {
  it('is a module that imports the built worker by its full address', () => {
    expect(workerBootstrap('https://site.test/site-cours/assets/pythonWorker-1.js')).toBe(
      'import "https://site.test/site-cours/assets/pythonWorker-1.js"\n',
    )
  })
})

describe('startPythonWorker', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('starts a module worker from a blob address, so that it keeps the policy of the page', async () => {
    const started: { address: string; options: WorkerOptions }[] = []
    vi.stubGlobal(
      'Worker',
      class {
        constructor(address: string, options: WorkerOptions) {
          started.push({ address, options })
        }
      },
    )
    let source: Blob | undefined
    const revoke = vi.fn<(address: string) => void>()
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL: (blob: Blob) => {
          source = blob
          return 'blob:https://site.test/1'
        },
        revokeObjectURL: revoke,
      }),
    )

    startPythonWorker(
      'https://site.test/site-cours/cours/poo',
      '/site-cours/assets/pythonWorker-1.js',
    )

    expect(started).toEqual([{ address: 'blob:https://site.test/1', options: { type: 'module' } }])
    expect(await source?.text()).toBe(
      'import "https://site.test/site-cours/assets/pythonWorker-1.js"\n',
    )
    expect(revoke).toHaveBeenCalledWith('blob:https://site.test/1')
  })
})
