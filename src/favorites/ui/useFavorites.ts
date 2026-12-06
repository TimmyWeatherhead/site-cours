/**
 * The favorites of the visitor, shared by every part of the site that shows
 * them (course page, cards of the home page, side bar, « Réviser » page) and
 * kept at each change.
 */
import { computed, readonly, shallowRef, type ShallowRef } from 'vue'
import type { FavoriteStore } from '../application/favoriteStore.ts'
import {
  EMPTY_FAVORITES,
  favoriteIds,
  isFavorite,
  toggleFavorite,
  type FavoriteCourses,
} from '../domain/favoriteCourses.ts'
import {
  browserFavoriteStore,
  localFavoriteStorage,
} from '../infrastructure/browserFavoriteStore.ts'

let store: FavoriteStore | null | undefined
let state: ShallowRef<FavoriteCourses> | undefined

/** Replaces the store (tests), or goes back to the browser one with null. */
export function useFavoriteStore(replacement: FavoriteStore | null): void {
  store = replacement ?? undefined
  state = undefined
}

function currentStore(): FavoriteStore | null {
  if (store === undefined) {
    const storage = localFavoriteStorage()
    store = storage ? browserFavoriteStore(storage) : null
  }
  return store
}

function favoritesState(): ShallowRef<FavoriteCourses> {
  state ??= shallowRef(currentStore()?.load() ?? EMPTY_FAVORITES)
  return state
}

export function useFavorites() {
  const favorites = favoritesState()
  return {
    favorites: readonly(favorites),
    count: computed(() => favorites.value.courses.length),
    isFavorite: (courseId: string) => isFavorite(favorites.value, courseId),
    /** The favorites still published, last starred first. */
    publishedIds: (published: ReadonlySet<string>) => favoriteIds(favorites.value, published),
    toggle(courseId: string) {
      favorites.value = toggleFavorite(favorites.value, courseId, new Date())
      currentStore()?.save(favorites.value)
    },
  }
}
