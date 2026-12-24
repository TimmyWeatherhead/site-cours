import { describe, expect, it } from 'vitest'
import { chapterPlace, MENU_TOP } from '../../domain/menuPlace.ts'
import {
  browserMenuPlaceStore,
  MENU_PLACE_STORAGE_KEY,
  type MenuPlaceStorage,
} from '../browserMenuPlaceStore.ts'

function memoryStorage(): MenuPlaceStorage & { items: Map<string, string> } {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  }
}

describe('browserMenuPlaceStore', () => {
  it('keeps the last place chosen under its own key', () => {
    const storage = memoryStorage()
    browserMenuPlaceStore(storage).savePlace(chapterPlace('maths', 'fil-1'))
    expect(storage.items.has(MENU_PLACE_STORAGE_KEY)).toBe(true)
    expect(browserMenuPlaceStore(storage).loadPlace()).toEqual(chapterPlace('maths', 'fil-1'))
  })

  it('reads nothing and saves nothing when the browser refuses its storage', () => {
    const refusing: MenuPlaceStorage = {
      getItem: () => {
        throw new Error('refused')
      },
      setItem: () => {
        throw new Error('refused')
      },
    }
    const store = browserMenuPlaceStore(refusing)
    expect(store.loadPlace()).toEqual(MENU_TOP)
    expect(() => store.savePlace(chapterPlace('maths', 'fil-1'))).not.toThrow()
  })
})
