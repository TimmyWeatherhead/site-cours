/**
 * The last place chosen in the side menu, kept in the browser
 * (`localStorage`) under its own key.
 */
import type { MenuPlaceStore } from '../application/menuPlaceStore.ts'
import { MENU_TOP, parseMenuPlace, serializeMenuPlace } from '../domain/menuPlace.ts'

export const MENU_PLACE_STORAGE_KEY = 'site-cours.menu'

/** The part of `localStorage` used here, replaced in tests. */
export type MenuPlaceStorage = Pick<Storage, 'getItem' | 'setItem'>

export function browserMenuPlaceStore(storage: MenuPlaceStorage): MenuPlaceStore {
  return {
    loadPlace() {
      try {
        return parseMenuPlace(storage.getItem(MENU_PLACE_STORAGE_KEY))
      } catch {
        // Private browsing: no place was chosen yet.
        return MENU_TOP
      }
    },
    savePlace(place) {
      try {
        storage.setItem(MENU_PLACE_STORAGE_KEY, serializeMenuPlace(place))
      } catch {
        // Storage refused: the place is forgotten when the page closes.
      }
    },
  }
}

/** The browser storage, or none when the browser refuses it. */
export function localMenuPlaceStorage(): MenuPlaceStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
