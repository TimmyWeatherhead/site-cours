import { describe, expect, it } from 'vitest'
import { EMPTY_FAVORITES, toggleFavorite } from '../../domain/favoriteCourses.ts'
import { browserFavoriteStore, FAVORITES_STORAGE_KEY } from '../browserFavoriteStore.ts'

function memoryStorage() {
  const data: Record<string, string> = {}
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => void (data[key] = value),
  }
}

describe('favorites kept in the browser', () => {
  it('keeps them under their own key, apart from the reading progress', () => {
    const storage = memoryStorage()
    const store = browserFavoriteStore(storage)
    const favorites = toggleFavorite(EMPTY_FAVORITES, 'a', new Date('2026-12-07T08:00:00Z'))
    store.save(favorites)
    expect(Object.keys(storage.data)).toEqual([FAVORITES_STORAGE_KEY])
    expect(browserFavoriteStore(storage).load()).toEqual(favorites)
  })

  it('gives no favorite and keeps working when the browser refuses its storage', () => {
    const refusing = {
      getItem: () => {
        throw new Error('private browsing')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    const store = browserFavoriteStore(refusing)
    expect(store.load()).toEqual(EMPTY_FAVORITES)
    expect(() => store.save(EMPTY_FAVORITES)).not.toThrow()
  })
})
