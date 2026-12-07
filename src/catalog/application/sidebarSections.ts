/**
 * Two ways through the side bar besides the chapters (asked by Timmy on
 * 2026-12-07): every course of a subject in one list (« Tous les cours »),
 * and the tip sheets of every subject together (« Tips »). The path pages
 * and the tip sheets are not courses (domain/pageKind.ts), so « Tous les
 * cours » leaves them out; the tip sheets are the pages of each `tips/`
 * chapter.
 */
import { isLesson, TIPS_CHAPTER_ID } from '../domain/pageKind.ts'
import type { SubjectDocument } from './contentDocuments.ts'

export interface LessonLine {
  readonly id: string
  readonly title: string
  /** Name of the chapter of the course. */
  readonly chapter: string
}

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

/** Every course of a subject, chapter after chapter, in their order. */
export function subjectLessons(subject: SubjectDocument): readonly LessonLine[] {
  return subject.chapters
    .filter((chapter) => isLesson(chapter.id))
    .flatMap((chapter) =>
      chapter.courses.map((course) => ({
        id: course.id,
        title: course.title,
        chapter: chapter.name,
      })),
    )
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
