/**
 * The last branch unfolded in the side menu, kept in the browser
 * (`localStorage`) under its own key.
 */
import type { MenuFoldingStore } from '../application/menuFoldingStore.ts'
import { parseLastUnfolded, serializeLastUnfolded } from '../domain/menuFolding.ts'

export const MENU_FOLDING_STORAGE_KEY = 'site-cours.menu'

/** The part of `localStorage` used here, replaced in tests. */
export type MenuFoldingStorage = Pick<Storage, 'getItem' | 'setItem'>

export function browserMenuFoldingStore(storage: MenuFoldingStorage): MenuFoldingStore {
  return {
    loadLastUnfolded() {
      try {
        return parseLastUnfolded(storage.getItem(MENU_FOLDING_STORAGE_KEY))
      } catch {
        // Private browsing: nothing was unfolded yet.
        return []
      }
    },
    saveLastUnfolded(branch) {
      try {
        storage.setItem(MENU_FOLDING_STORAGE_KEY, serializeLastUnfolded(branch))
      } catch {
        // Storage refused: the branch is forgotten when the page closes.
      }
    },
  }
}

/** The browser storage, or none when the browser refuses it. */
export function localMenuFoldingStorage(): MenuFoldingStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
