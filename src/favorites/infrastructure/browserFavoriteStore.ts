/**
 * The favorites kept in the browser (`localStorage`), beside the reading
 * progress but under their own key: forgetting the progress keeps the stars.
 */
import type { FavoriteStore } from '../application/favoriteStore.ts'
import { EMPTY_FAVORITES, parseFavorites, serializeFavorites } from '../domain/favoriteCourses.ts'

export const FAVORITES_STORAGE_KEY = 'site-cours.favoris'

/** The part of `localStorage` used here, replaced in tests. */
export type FavoriteStorage = Pick<Storage, 'getItem' | 'setItem'>

export function browserFavoriteStore(storage: FavoriteStorage): FavoriteStore {
  return {
    load() {
      try {
        return parseFavorites(storage.getItem(FAVORITES_STORAGE_KEY))
      } catch {
        // Private browsing: nothing is known yet.
        return EMPTY_FAVORITES
      }
    },
    save(favorites) {
      try {
        storage.setItem(FAVORITES_STORAGE_KEY, serializeFavorites(favorites))
      } catch {
        // Storage refused: the stars last until the page closes.
      }
    },
  }
}

/** The browser storage, or none when the browser refuses it. */
export function localFavoriteStorage(): FavoriteStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
