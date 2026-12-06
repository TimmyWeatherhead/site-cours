import { describe, expect, it } from 'vitest'
import {
  EMPTY_FAVORITES,
  FAVORITES_FORMAT_VERSION,
  favoriteIds,
  isFavorite,
  parseFavorites,
  serializeFavorites,
  toggleFavorite,
  type FavoriteCourses,
} from '../favoriteCourses.ts'

const monday = new Date('2026-12-07T08:00:00.000Z')
const tuesday = new Date('2026-12-08T08:00:00.000Z')

describe('favorite courses', () => {
  it('starts with no favorite', () => {
    expect(isFavorite(EMPTY_FAVORITES, 'maths/fil-1/droites')).toBe(false)
    expect(favoriteIds(EMPTY_FAVORITES, new Set(['maths/fil-1/droites']))).toEqual([])
  })

  it('adds a course, then takes it back on the second toggle', () => {
    const added = toggleFavorite(EMPTY_FAVORITES, 'maths/fil-1/droites', monday)
    expect(isFavorite(added, 'maths/fil-1/droites')).toBe(true)
    const removed = toggleFavorite(added, 'maths/fil-1/droites', tuesday)
    expect(isFavorite(removed, 'maths/fil-1/droites')).toBe(false)
  })

  it('lists the last course added first', () => {
    let favorites = toggleFavorite(EMPTY_FAVORITES, 'a', monday)
    favorites = toggleFavorite(favorites, 'b', tuesday)
    expect(favoriteIds(favorites, new Set(['a', 'b']))).toEqual(['b', 'a'])
  })

  it('leaves out a favorite course that is no longer published, without forgetting it', () => {
    const favorites = toggleFavorite(EMPTY_FAVORITES, 'gone', monday)
    expect(favoriteIds(favorites, new Set(['other']))).toEqual([])
    expect(isFavorite(favorites, 'gone')).toBe(true)
  })

  it('never changes the favorites it was given', () => {
    const before: FavoriteCourses = { courses: [] }
    toggleFavorite(before, 'a', monday)
    expect(before.courses).toEqual([])
  })
})

describe('saved favorites', () => {
  it('reads back what it wrote', () => {
    const favorites = toggleFavorite(EMPTY_FAVORITES, 'a', monday)
    expect(parseFavorites(serializeFavorites(favorites))).toEqual(favorites)
  })

  it('writes the version of its format', () => {
    expect(JSON.parse(serializeFavorites(EMPTY_FAVORITES))).toMatchObject({
      version: FAVORITES_FORMAT_VERSION,
    })
  })

  it.each([
    ['nothing saved', null],
    ['damaged text', '{oops'],
    ['another version', JSON.stringify({ version: FAVORITES_FORMAT_VERSION + 1, courses: [] })],
    ['no list', JSON.stringify({ version: FAVORITES_FORMAT_VERSION, courses: 'a' })],
  ])('reads %s as no favorite', (_case, text) => {
    expect(parseFavorites(text)).toEqual(EMPTY_FAVORITES)
  })

  it('drops damaged entries and repeated courses, keeps the others', () => {
    const text = JSON.stringify({
      version: FAVORITES_FORMAT_VERSION,
      courses: [
        { id: 'a', addedAt: monday.toISOString() },
        { id: 3, addedAt: monday.toISOString() },
        { id: 'b' },
        { id: 'a', addedAt: tuesday.toISOString() },
      ],
    })
    expect(parseFavorites(text)).toEqual({ courses: [{ id: 'a', addedAt: monday.toISOString() }] })
  })
})
