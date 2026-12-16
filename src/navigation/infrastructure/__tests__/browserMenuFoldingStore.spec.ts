import { describe, expect, it } from 'vitest'
import { gradeBranch } from '../../domain/menuFolding.ts'
import {
  browserMenuFoldingStore,
  MENU_FOLDING_STORAGE_KEY,
  type MenuFoldingStorage,
} from '../browserMenuFoldingStore.ts'

function memoryStorage(): MenuFoldingStorage & { items: Map<string, string> } {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  }
}

describe('browserMenuFoldingStore', () => {
  it('keeps the last branch unfolded under its own key', () => {
    const storage = memoryStorage()
    browserMenuFoldingStore(storage).saveLastUnfolded(gradeBranch('maths', 'bac-1'))
    expect(storage.items.has(MENU_FOLDING_STORAGE_KEY)).toBe(true)
    expect(browserMenuFoldingStore(storage).loadLastUnfolded()).toEqual(
      gradeBranch('maths', 'bac-1'),
    )
  })

  it('reads nothing and saves nothing when the browser refuses its storage', () => {
    const refusing: MenuFoldingStorage = {
      getItem: () => {
        throw new Error('refused')
      },
      setItem: () => {
        throw new Error('refused')
      },
    }
    const store = browserMenuFoldingStore(refusing)
    expect(store.loadLastUnfolded()).toEqual([])
    expect(() => store.saveLastUnfolded(['subject:maths'])).not.toThrow()
  })
})
