/**
 * What the side menu shows (navigation/domain/menuPlace.ts): the level of
 * the catalog at a place, the place of the page being read, and the tip
 * sheets of every subject together (« Tips »), which are the pages of each
 * `tips/` chapter.
 */
import { chapterPlace, subjectPlace, type MenuPlace } from '../../navigation/domain/menuPlace.ts'
import { TIPS_CHAPTER_ID } from '../domain/pageKind.ts'
import type { ChapterDocument, SubjectDocument } from './contentDocuments.ts'
import { COURSE_ROUTE, SUBJECT_ROUTE } from './contentPaths.ts'

export interface TipSheet {
  readonly id: string
  readonly title: string
}

export interface TipSheetGroup {
  readonly subjectId: string
  /** Name of the subject. */
  readonly subject: string
  readonly sheets: readonly TipSheet[]
}

/** The tip sheets of each subject that has some, in subject order. */
export function tipSheets(subjects: readonly SubjectDocument[]): readonly TipSheetGroup[] {
  return subjects.flatMap((subject) => {
    const sheets = subject.chapters
      .filter((chapter) => chapter.id === TIPS_CHAPTER_ID)
      .flatMap((chapter) => chapter.courses.map(({ id, title }) => ({ id, title })))
    return sheets.length > 0 ? [{ subjectId: subject.id, subject: subject.name, sheets }] : []
  })
}

/** One level of the menu: the subjects, the chapters of one, or the courses of a chapter. */
export type MenuLevel =
  | { readonly kind: 'subjects' }
  | { readonly kind: 'chapters'; readonly subject: SubjectDocument }
  | {
      readonly kind: 'courses'
      readonly subject: SubjectDocument
      readonly chapter: ChapterDocument
      /** The chapter after this one in the subject, if any. */
      readonly next: ChapterDocument | undefined
    }

/** The level at a place; a place the catalog no longer has falls back to the level above. */
export function menuLevel(
  subjects: readonly SubjectDocument[],
  { subjectId, chapterId }: MenuPlace,
): MenuLevel {
  const subject = subjects.find(({ id }) => id === subjectId)
  if (!subject) return { kind: 'subjects' }
  const index = subject.chapters.findIndex(({ id }) => id === chapterId)
  const chapter = subject.chapters[index]
  if (!chapter) return { kind: 'chapters', subject }
  return { kind: 'courses', subject, chapter, next: subject.chapters[index + 1] }
}

/** The place of the page at `path`: a chapter for a course, a subject for its page. */
export function menuPlaceOfPage(
  subjects: readonly SubjectDocument[],
  path: string,
): MenuPlace | undefined {
  const subjectPrefix = `${SUBJECT_ROUTE}/`
  if (path.startsWith(subjectPrefix)) {
    const id = path.slice(subjectPrefix.length).split('/')[0]
    return subjects.some((subject) => subject.id === id) ? subjectPlace(id!) : undefined
  }
  const coursePrefix = `${COURSE_ROUTE}/`
  if (!path.startsWith(coursePrefix)) return undefined
  const courseId = decodeURIComponent(path.slice(coursePrefix.length))
  for (const subject of subjects) {
    for (const chapter of subject.chapters) {
      if (chapter.courses.some((course) => course.id === courseId)) {
        return chapterPlace(subject.id, chapter.id)
      }
    }
  }
  return undefined
}
