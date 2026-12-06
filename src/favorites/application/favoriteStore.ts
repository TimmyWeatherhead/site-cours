/**
 * Port: where the favorites are kept between two visits. The browser
 * implementation is in infrastructure/; tests use one in memory.
 */
import type { FavoriteCourses } from '../domain/favoriteCourses.ts'

export interface FavoriteStore {
  load(): FavoriteCourses
  save(favorites: FavoriteCourses): void
}
