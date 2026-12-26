import { describe, expect, it, vi } from 'vitest'
import { NO_MARKS } from '../../domain/exerciseMarks.ts'
import { startSession } from '../../domain/trainingSession.ts'
import { browserTrainingStore, MARKS_KEY, SESSION_KEY } from '../browserTrainingStore.ts'
import { createHttpExerciseIndexSource } from '../httpExerciseIndexSource.ts'

function memoryStorage(data: Record<string, string> = {}) {
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => void (data[key] = value),
    removeItem: (key: string) => void delete data[key],
  }
}
const marks = { 'c#e': { mark: 'again', markedAt: '2026-12-26T10:00:00.000Z' } } as const

describe('what the browser keeps of the training', () => {
  it('keeps the marks for the next visit and the session for the tab, then forgets both', () => {
    const lasting = memoryStorage()
    const tab = memoryStorage()
    const open = () =>
      browserTrainingStore(
        () => lasting,
        () => tab,
      )
    open().saveMarks(marks)
    open().saveSession(startSession(['c#e']))
    expect(open().loadMarks()).toEqual(marks)
    expect(open().loadSession()).toEqual({ exerciseIds: ['c#e'], outcomes: [] })
    open().saveSession(startSession(['c#e'], 'x/y/z'))
    expect(open().loadSession()?.basesFor).toBe('x/y/z')
    open().forget()
    expect(lasting.data).toEqual({})
    expect(tab.data).toEqual({})
  })

  it('keeps them until the page closes when the browser refuses', () => {
    const refuse = () => {
      throw new Error('refused')
    }
    const store = browserTrainingStore(refuse, refuse)
    expect(store.loadMarks()).toEqual(NO_MARKS)
    store.saveMarks(marks)
    store.saveSession(startSession(['c#e']))
    expect(store.loadMarks()).toEqual(marks)
    expect(store.loadSession()?.exerciseIds).toEqual(['c#e'])
  })

  it('keeps the reminders, without one that is damaged', () => {
    const { mark, markedAt } = marks['c#e']
    const kept = (reminder?: unknown) => ({ mark, markedAt, ...(reminder ? { reminder } : {}) })
    const lasting = memoryStorage({
      [MARKS_KEY]: JSON.stringify({
        version: 1,
        value: {
          soon: kept({ passes: 2, dueOn: '2027-01-02' }),
          learned: kept({ passes: 4, dueOn: null }),
          far: kept({ passes: 9, dueOn: '2027-01-02' }),
          never: kept({ passes: 1, dueOn: 'demain' }),
          undated: { mark, markedAt: 'hier' },
        },
      }),
    })
    const store = browserTrainingStore(() => lasting, memoryStorage)
    expect(store.loadMarks()).toEqual({
      soon: kept({ passes: 2, dueOn: '2027-01-02' }),
      learned: kept({ passes: 4, dueOn: null }),
      far: kept(),
      never: kept(),
    })
  })

  it('ignores a damaged save, and a mark it does not know', () => {
    const lasting = memoryStorage({
      [MARKS_KEY]: JSON.stringify({ version: 1, value: { ...marks, x: { mark: 'autre' } } }),
    })
    const tab = memoryStorage({ [SESSION_KEY]: '{abîmé' })
    const store = browserTrainingStore(
      () => lasting,
      () => tab,
    )
    expect(store.loadMarks()).toEqual(marks)
    expect(store.loadSession()).toBeUndefined()
    tab.data[SESSION_KEY] = JSON.stringify({
      version: 1,
      value: { exerciseIds: ['a'], outcomes: ['passed', 'passed'] },
    })
    expect(store.loadSession()).toBeUndefined()
  })
})

describe('list of the exercises over HTTP', () => {
  it('is loaded once, and asked again after a failure', async () => {
    const index = { schemaVersion: 1, courses: [] }
    const fetchJson = vi
      .fn<(url: string) => Promise<Response>>()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockImplementation(async () => new Response(JSON.stringify(index)))
    const source = createHttpExerciseIndexSource('/site/content/', fetchJson)
    await expect(source.loadExerciseIndex()).rejects.toThrow('503')
    expect(await source.loadExerciseIndex()).toEqual(index)
    await source.loadExerciseIndex()
    expect(fetchJson).toHaveBeenCalledTimes(2)
    expect(fetchJson).toHaveBeenCalledWith('/site/content/exercises.json')
  })
})
