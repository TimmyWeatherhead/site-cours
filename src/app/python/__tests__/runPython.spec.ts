import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PythonRequest, PythonResult } from '../pythonProtocol.ts'
import { createPythonRunner, type PythonWorker } from '../runPython.ts'

/** A worker that answers each request with what `answer` gives, or never. */
function fakeWorker(answer: (request: PythonRequest) => Omit<PythonResult, 'id'> | null) {
  const listeners: ((event: MessageEvent<PythonResult>) => void)[] = []
  const sent: PythonRequest[] = []
  const worker: PythonWorker & { sent: PythonRequest[]; terminated: boolean } = {
    sent,
    terminated: false,
    postMessage(request) {
      sent.push(request)
      const result = answer(request)
      if (result) {
        queueMicrotask(() => {
          for (const listener of listeners) {
            listener({ data: { id: request.id, ...result } } as MessageEvent<PythonResult>)
          }
        })
      }
    },
    addEventListener: (_type, listener) => void listeners.push(listener),
    terminate() {
      worker.terminated = true
    },
  }
  return worker
}

describe('running Python', () => {
  afterEach(() => vi.useRealTimers())

  it('sends the code, the course and the copy of Python in the site, and gives what it printed', async () => {
    const worker = fakeWorker(() => ({ ok: true, output: 'Félix se déplace.' }))
    const runner = createPythonRunner('/site-cours/', () => worker)
    expect(runner.loaded).toBe(false)
    expect(await runner.run('chat.se_deplacer()', 'poo')).toEqual({
      kind: 'done',
      output: 'Félix se déplace.',
    })
    expect(worker.sent[0]).toMatchObject({
      code: 'chat.se_deplacer()',
      session: 'poo',
      indexURL: '/site-cours/pyodide/',
    })
    expect(runner.loaded).toBe(true)
  })

  it('gives the traceback of an error after what was printed', async () => {
    const worker = fakeWorker(() => ({ ok: false, output: 'avant', error: 'NameError: x' }))
    const runner = createPythonRunner('/', () => worker)
    expect(await runner.run('print("avant"); x', 'poo')).toEqual({
      kind: 'error',
      output: 'avant',
      error: 'NameError: x',
    })
  })

  it('stops a program that runs too long, and starts a new Python for the next one', async () => {
    vi.useFakeTimers()
    const first = fakeWorker((request) =>
      request.code === 'pass' ? { ok: true, output: '' } : null,
    )
    const second = fakeWorker(() => ({ ok: true, output: 'de nouveau' }))
    const workers = [first, second]
    const runner = createPythonRunner('/', () => workers.shift()!, 100)
    await runner.run('pass', 'poo')
    const endless = runner.run('while True: pass', 'poo')
    await vi.advanceTimersByTimeAsync(100)
    expect(await endless).toEqual({ kind: 'timeout', output: '' })
    expect(first.terminated).toBe(true)
    expect(await runner.run('print("de nouveau")', 'poo')).toEqual({
      kind: 'done',
      output: 'de nouveau',
    })
    expect(second.sent).toHaveLength(1)
  })

  it('says when Python could not be loaded', async () => {
    const worker = fakeWorker(() => ({ ok: false, output: '', unavailable: true }))
    const runner = createPythonRunner('/', () => worker)
    expect(await runner.run('pass', 'poo')).toEqual({ kind: 'unavailable' })
    expect(worker.terminated).toBe(true)
  })
})
