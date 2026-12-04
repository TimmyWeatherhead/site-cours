import { describe, expect, it } from 'vitest'
import {
  courseState,
  courseToResume,
  EMPTY_PROGRESS,
  forgetProgress,
  markRead,
  PROGRESS_STORAGE_KEY,
  readProgress,
  recordReading,
  saveProgress,
  type ProgressStorage,
} from '../readingProgress.ts'

function memoryStorage(initial: Record<string, string> = {}): ProgressStorage & {
  data: Record<string, string>
} {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  }
}

const MONDAY = new Date('2026-12-07T10:00:00.000Z')
const TUESDAY = new Date('2026-12-08T10:00:00.000Z')
const intro = { anchor: 'intro', title: '1 Introduction' }

describe('reading progress', () => {
  it('keeps the furthest point reached and the section being read', () => {
    let progress = recordReading(EMPTY_PROGRESS, 'poo', { percent: 40, section: intro }, MONDAY)
    progress = recordReading(progress, 'poo', { percent: 25, section: null }, TUESDAY)
    expect(progress.courses.poo).toEqual({
      percent: 40,
      section: intro,
      read: false,
      visitedAt: TUESDAY.toISOString(),
    })
    expect(courseState(progress, 'poo')).toBe('started')
    expect(courseState(progress, 'uml')).toBe('new')
  })

  it('counts a course read once its end is reached, and keeps it read', () => {
    let progress = recordReading(EMPTY_PROGRESS, 'poo', { percent: 130, section: null }, MONDAY)
    expect(progress.courses.poo?.percent).toBe(100)
    progress = recordReading(progress, 'poo', { percent: 10, section: null }, TUESDAY)
    expect(courseState(progress, 'poo')).toBe('read')
  })

  it('marks a course read by hand, or takes it back', () => {
    let progress = markRead(EMPTY_PROGRESS, 'poo', true, MONDAY)
    expect(courseState(progress, 'poo')).toBe('read')
    progress = recordReading(progress, 'poo', { percent: 100, section: null }, MONDAY)
    progress = markRead(progress, 'poo', false, TUESDAY)
    expect(progress.courses.poo).toMatchObject({ read: false, percent: 99 })
  })

  it('offers to take up the last course visited that is not read, among those published', () => {
    let progress = recordReading(EMPTY_PROGRESS, 'poo', { percent: 40, section: intro }, MONDAY)
    progress = recordReading(progress, 'uml', { percent: 10, section: null }, TUESDAY)
    expect(courseToResume(progress, new Set(['poo', 'uml']))?.id).toBe('uml')
    expect(courseToResume(progress, new Set(['poo']))?.id).toBe('poo')
    progress = markRead(progress, 'poo', true, TUESDAY)
    expect(courseToResume(progress, new Set(['poo']))).toBeNull()
  })
})

describe('saving the progress', () => {
  it('reads back what it saved', () => {
    const storage = memoryStorage()
    const progress = recordReading(EMPTY_PROGRESS, 'poo', { percent: 40, section: intro }, MONDAY)
    saveProgress(storage, progress)
    expect(readProgress(storage)).toEqual(progress)
  })

  it('starts empty from nothing, a damaged save or another version, and drops bad entries', () => {
    expect(readProgress(memoryStorage())).toEqual(EMPTY_PROGRESS)
    expect(readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: '{oops' }))).toEqual(EMPTY_PROGRESS)
    expect(
      readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: '{"version":9,"courses":{}}' })),
    ).toEqual(EMPTY_PROGRESS)
    const saved = JSON.stringify({
      version: 1,
      courses: { poo: { percent: 'x', visitedAt: 'hier' }, uml: 'oops' },
    })
    expect(readProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: saved }))).toEqual({
      courses: { poo: { percent: 0, section: null, read: false, visitedAt: 'hier' } },
    })
  })

  it('survives a storage that refuses everything', () => {
    const refusing: ProgressStorage = {
      getItem: () => {
        throw new Error('refusé')
      },
      setItem: () => {
        throw new Error('refusé')
      },
      removeItem: () => {
        throw new Error('refusé')
      },
    }
    expect(readProgress(refusing)).toEqual(EMPTY_PROGRESS)
    expect(() => saveProgress(refusing, EMPTY_PROGRESS)).not.toThrow()
    expect(forgetProgress(refusing)).toEqual(EMPTY_PROGRESS)
  })

  it('forgets everything on demand', () => {
    const storage = memoryStorage({ [PROGRESS_STORAGE_KEY]: '{}' })
    forgetProgress(storage)
    expect(storage.data).toEqual({})
  })
})
