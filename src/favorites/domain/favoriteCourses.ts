/**
 * Favorite courses of the visitor: the courses they starred to find them
 * again quickly. There is no account and no server, so the favorites live in
 * the browser only, as the reading progress does. Pure rules here; keeping
 * them is the job of a FavoriteStore (application).
 */

/** Raised when the saved format changes: an older save is then read as empty. */
export const FAVORITES_FORMAT_VERSION = 1

export interface FavoriteCourse {
  /** Course identifier, as in the catalog (`subject/chapter/course`). */
  readonly id: string
  /** ISO 8601 date the course was starred. */
  readonly addedAt: string
}

export interface FavoriteCourses {
  /** Last starred first. */
  readonly courses: readonly FavoriteCourse[]
}

export const EMPTY_FAVORITES: FavoriteCourses = { courses: [] }

export function isFavorite(favorites: FavoriteCourses, courseId: string): boolean {
  return favorites.courses.some((course) => course.id === courseId)
}

/** Stars a course, or takes the star back when it already has one. */
export function toggleFavorite(
  favorites: FavoriteCourses,
  courseId: string,
  now: Date,
): FavoriteCourses {
  if (isFavorite(favorites, courseId)) {
    return { courses: favorites.courses.filter((course) => course.id !== courseId) }
  }
  return { courses: [{ id: courseId, addedAt: now.toISOString() }, ...favorites.courses] }
}

/**
 * The favorites to show, last starred first: a course no longer published is
 * left out but kept, so that it comes back if the course comes back.
 */
export function favoriteIds(
  favorites: FavoriteCourses,
  publishedIds: ReadonlySet<string>,
): string[] {
  return favorites.courses.map((course) => course.id).filter((id) => publishedIds.has(id))
}

export function serializeFavorites(favorites: FavoriteCourses): string {
  return JSON.stringify({ version: FAVORITES_FORMAT_VERSION, courses: favorites.courses })
}

/** Reads a save; nothing saved, a damaged save or another version give no favorite. */
export function parseFavorites(text: string | null): FavoriteCourses {
  if (text === null) return EMPTY_FAVORITES
  let saved: unknown
  try {
    saved = JSON.parse(text)
  } catch {
    return EMPTY_FAVORITES
  }
  if (!isRecord(saved) || saved.version !== FAVORITES_FORMAT_VERSION) return EMPTY_FAVORITES
  if (!Array.isArray(saved.courses)) return EMPTY_FAVORITES
  const courses: FavoriteCourse[] = []
  const seen = new Set<string>()
  for (const entry of saved.courses) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.addedAt !== 'string') {
      continue
    }
    if (seen.has(entry.id)) continue
    seen.add(entry.id)
    courses.push({ id: entry.id, addedAt: entry.addedAt })
  }
  return { courses }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
