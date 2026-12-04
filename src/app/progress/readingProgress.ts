/**
 * Reading progress of the visitor (point 3), kept in the browser only: no
 * account, no server. For each course opened, how far down the text was
 * read (the furthest point reached, in percent), the section being read the
 * last time, and whether the course is read. A course reached to its end
 * counts as read; « Marquer comme lu » can say so earlier, or take it back.
 */
export const PROGRESS_STORAGE_KEY = 'site-cours.progression'
const VERSION = 1
/** Reached this far down the text, a course counts as read. */
export const READ_AT = 100

export interface CourseProgress {
  /** Furthest point of the text reached, from 0 to 100. */
  readonly percent: number
  /** Anchor and title of the section being read the last time, if any. */
  readonly section: { readonly anchor: string; readonly title: string } | null
  readonly read: boolean
  /** ISO 8601 date of the last visit. */
  readonly visitedAt: string
}

export interface ReadingProgress {
  readonly courses: Readonly<Record<string, CourseProgress>>
}

export type CourseState = 'read' | 'started' | 'new'

export const EMPTY_PROGRESS: ReadingProgress = { courses: {} }

/** The part of `localStorage` used here, replaced in tests. */
export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readProgress(storage: ProgressStorage): ReadingProgress {
  try {
    const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? 'null') as unknown
    if (!isRecord(saved) || saved.version !== VERSION || !isRecord(saved.courses)) {
      return EMPTY_PROGRESS
    }
    const courses: Record<string, CourseProgress> = {}
    for (const [id, value] of Object.entries(saved.courses)) {
      const course = readCourse(value)
      if (course) courses[id] = course
    }
    return { courses }
  } catch {
    // Private browsing or a damaged save: nothing is known yet.
    return EMPTY_PROGRESS
  }
}

export function saveProgress(storage: ProgressStorage, progress: ReadingProgress): void {
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: VERSION, ...progress }))
  } catch {
    // Storage refused: the progress lasts until the page closes.
  }
}

export function forgetProgress(storage: ProgressStorage): ReadingProgress {
  try {
    storage.removeItem(PROGRESS_STORAGE_KEY)
  } catch {
    // Nothing was kept anyway.
  }
  return EMPTY_PROGRESS
}

/** Where the reader is in a course: the furthest point is kept, the section is the current one. */
export function recordReading(
  progress: ReadingProgress,
  courseId: string,
  reading: { percent: number; section: CourseProgress['section'] },
  now: Date,
): ReadingProgress {
  const before = progress.courses[courseId]
  const percent = Math.max(before?.percent ?? 0, clampPercent(reading.percent))
  return withCourse(progress, courseId, {
    percent,
    section: reading.section ?? before?.section ?? null,
    read: (before?.read ?? false) || percent >= READ_AT,
    visitedAt: now.toISOString(),
  })
}

export function markRead(
  progress: ReadingProgress,
  courseId: string,
  read: boolean,
  now: Date,
): ReadingProgress {
  const before = progress.courses[courseId]
  return withCourse(progress, courseId, {
    // Taken back, the course starts again from where the reader is.
    percent: read ? (before?.percent ?? 0) : Math.min(before?.percent ?? 0, READ_AT - 1),
    section: before?.section ?? null,
    read,
    visitedAt: now.toISOString(),
  })
}

export function courseState(progress: ReadingProgress, courseId: string): CourseState {
  const course = progress.courses[courseId]
  if (!course) return 'new'
  return course.read ? 'read' : 'started'
}

/** The course to take up again: the last one visited and not read yet. */
export function courseToResume(
  progress: ReadingProgress,
  publishedIds: ReadonlySet<string>,
): { id: string; course: CourseProgress } | null {
  let best: { id: string; course: CourseProgress } | null = null
  for (const [id, course] of Object.entries(progress.courses)) {
    if (course.read || !publishedIds.has(id)) continue
    if (!best || course.visitedAt > best.course.visitedAt) best = { id, course }
  }
  return best
}

function withCourse(
  progress: ReadingProgress,
  courseId: string,
  course: CourseProgress,
): ReadingProgress {
  return { courses: { ...progress.courses, [courseId]: course } }
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(Math.min(100, Math.max(0, value)))
}

function readCourse(value: unknown): CourseProgress | undefined {
  if (!isRecord(value) || typeof value.visitedAt !== 'string') return undefined
  const section =
    isRecord(value.section) &&
    typeof value.section.anchor === 'string' &&
    typeof value.section.title === 'string'
      ? { anchor: value.section.anchor, title: value.section.title }
      : null
  return {
    percent: clampPercent(typeof value.percent === 'number' ? value.percent : 0),
    section,
    read: value.read === true,
    visitedAt: value.visitedAt,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
