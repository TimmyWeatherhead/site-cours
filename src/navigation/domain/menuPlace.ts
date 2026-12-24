/**
 * Where the visitor is in the side menu, which shows one level at a time
 * (chosen by Timmy on 2026-12-24, the whole tree being too long to read):
 * the subjects, then the chapters of a subject, then the courses of a
 * chapter.
 *
 * - The menu opens on the page being read: its subject and its chapter.
 * - On any other page it opens on the last place the visitor chose in it,
 *   kept between two visits.
 *
 * Pure rules here; keeping the last place is the job of a MenuPlaceStore
 * (application).
 */
export interface MenuPlace {
  /** The subject shown, null for the list of the subjects. */
  readonly subjectId: string | null
  /** The chapter shown, null for the list of the chapters of the subject. */
  readonly chapterId: string | null
}

/** Raised when the saved format changes: an older save is then read as the top. */
export const MENU_PLACE_FORMAT_VERSION = 2

/** The list of the subjects. */
export const MENU_TOP: MenuPlace = { subjectId: null, chapterId: null }

export function subjectPlace(subjectId: string): MenuPlace {
  return { subjectId, chapterId: null }
}

export function chapterPlace(subjectId: string, chapterId: string): MenuPlace {
  return { subjectId, chapterId }
}

export function serializeMenuPlace({ subjectId, chapterId }: MenuPlace): string {
  return JSON.stringify({ version: MENU_PLACE_FORMAT_VERSION, subjectId, chapterId })
}

export function parseMenuPlace(text: string | null): MenuPlace {
  if (text === null) return MENU_TOP
  let saved: unknown
  try {
    saved = JSON.parse(text)
  } catch {
    return MENU_TOP
  }
  if (typeof saved !== 'object' || saved === null) return MENU_TOP
  const { version, subjectId, chapterId } = saved as Record<string, unknown>
  if (version !== MENU_PLACE_FORMAT_VERSION || typeof subjectId !== 'string') return MENU_TOP
  return typeof chapterId === 'string'
    ? chapterPlace(subjectId, chapterId)
    : subjectPlace(subjectId)
}
