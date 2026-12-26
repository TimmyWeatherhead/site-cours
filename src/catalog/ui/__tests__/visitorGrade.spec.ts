import { describe, expect, it } from 'vitest'
import { READER_GRADE_STORAGE_KEY } from '../../../reading/ui/readerGrade.ts'
import { readVisitorGrade, saveVisitorGrade, VISITOR_GRADE_STORAGE_KEY } from '../visitorGrade.ts'

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    values,
  }
}

describe('visitor grade', () => {
  it('keeps the year chosen, apart from the year of « Lire au niveau »', () => {
    const storage = memory({ [READER_GRADE_STORAGE_KEY]: 'seconde' })
    saveVisitorGrade(storage, 'bac-1')
    expect(readVisitorGrade(storage)).toBe('bac-1')
    expect(storage.values.get(READER_GRADE_STORAGE_KEY)).toBe('seconde')
  })

  it('forgets it when the visitor goes back to every year', () => {
    const storage = memory({ [VISITOR_GRADE_STORAGE_KEY]: 'terminale' })
    saveVisitorGrade(storage, null)
    expect(readVisitorGrade(storage)).toBeNull()
  })

  it('does without a storage that refuses', () => {
    const refuse = () => {
      throw new Error('refusé')
    }
    const refusing = { getItem: refuse, setItem: refuse, removeItem: refuse }
    expect(readVisitorGrade(refusing)).toBeNull()
    expect(() => saveVisitorGrade(refusing, 'terminale')).not.toThrow()
  })
})
