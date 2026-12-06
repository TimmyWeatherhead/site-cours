import { describe, expect, it } from 'vitest'
import { READER_GRADE_STORAGE_KEY, readReaderGrade, saveReaderGrade } from '../readerGrade.ts'

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    values,
  }
}

describe('reader grade', () => {
  it('keeps the year chosen by the visitor in the browser', () => {
    const storage = memory()
    saveReaderGrade(storage, 'seconde')
    expect(storage.values.get(READER_GRADE_STORAGE_KEY)).toBe('seconde')
    expect(readReaderGrade(storage)).toBe('seconde')
  })

  it('forgets it when the visitor goes back to the level of the course', () => {
    const storage = memory({ [READER_GRADE_STORAGE_KEY]: 'seconde' })
    saveReaderGrade(storage, null)
    expect(readReaderGrade(storage)).toBeNull()
  })

  it('reads nothing when the storage refuses', () => {
    const refusing = {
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
    expect(readReaderGrade(refusing)).toBeNull()
    expect(() => saveReaderGrade(refusing, '3eme')).not.toThrow()
  })
})
