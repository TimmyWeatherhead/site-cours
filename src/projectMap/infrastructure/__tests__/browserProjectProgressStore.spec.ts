import { describe, expect, it } from 'vitest'
import { browserProjectProgressStore } from '../browserProjectProgressStore.ts'

describe('browser project progress store', () => {
  it('keeps the ticks between two visits', () => {
    const data = new Map<string, string>()
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    }
    browserProjectProgressStore(() => storage).save({ general: ['raci'] })
    expect(browserProjectProgressStore(() => storage).load()).toEqual({ general: ['raci'] })
  })

  it('works without storage: nothing is kept, nothing breaks', () => {
    const store = browserProjectProgressStore(() => {
      throw new Error('refused')
    })
    expect(store.load()).toEqual({})
    expect(() => store.save({ general: ['raci'] })).not.toThrow()
  })
})
