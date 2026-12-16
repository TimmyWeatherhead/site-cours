/**
 * Two ways through the side bar besides the chapters (asked by Timmy on
 * 2026-12-07): every course of a subject in one list (« Tous les cours »),
 * and the tip sheets of every subject together (« Tips »). The path pages
 * and the tip sheets are not courses (domain/pageKind.ts), so « Tous les
 * cours » leaves them out; the tip sheets are the pages of each `tips/`
 * chapter.
 */
import {
  chapterBranch,
  subjectBranch,
  type MenuBranch,
} from '../../navigation/domain/menuFolding.ts'
import { isLesson, TIPS_CHAPTER_ID } from '../domain/pageKind.ts'
import type { SubjectDocument } from './contentDocuments.ts'
import { COURSE_ROUTE, SUBJECT_ROUTE } from './contentPaths.ts'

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

/** A school year of the scale declared in the root `index.md` (reading guide). */
export interface GradeLabel {
  readonly id: string
  readonly name: string
  readonly rank: number
}

/** The courses of one school year in « Tous les cours ». */
export interface GradeLessons {
  readonly id: string
  readonly name: string
  readonly lessons: readonly LessonLine[]
}

/** Group of the courses whose school year is not known, after every year. */
export const OTHER_GRADE: Pick<GradeLessons, 'id' | 'name'> = {
  id: 'autres',
  name: 'Autres cours',
}

/**
 * « Tous les cours » of a subject sorted by school year (asked by Timmy on
 * 2026-12-16), from 3ème to BAC+5: the years without a course of the
 * subject are left out, and the courses keep their order within a year.
 */
export function lessonsByGrade(
  subject: SubjectDocument,
  grades: readonly GradeLabel[],
  gradeRankOf: (courseId: string) => number | null,
): readonly GradeLessons[] {
  const lessons = subjectLessons(subject)
  const byRank = [...grades]
    .sort((a, b) => a.rank - b.rank)
    .map((grade) => ({
      id: grade.id,
      name: grade.name,
      lessons: lessons.filter((lesson) => gradeRankOf(lesson.id) === grade.rank),
    }))
  const known = new Set(grades.map((grade) => grade.rank))
  const others = lessons.filter((lesson) => {
    const rank = gradeRankOf(lesson.id)
    return rank === null || !known.has(rank)
  })
  return [...byRank, { ...OTHER_GRADE, lessons: others }].filter(
    (group) => group.lessons.length > 0,
  )
}

/** Branch of the menu that holds the page at `path`: a chapter for a course, a subject for its page. */
export function currentMenuBranch(
  subjects: readonly SubjectDocument[],
  path: string,
): MenuBranch | undefined {
  const subjectPrefix = `${SUBJECT_ROUTE}/`
  if (path.startsWith(subjectPrefix)) {
    const id = path.slice(subjectPrefix.length).split('/')[0]
    return subjects.some((subject) => subject.id === id) ? subjectBranch(id!) : undefined
  }
  const coursePrefix = `${COURSE_ROUTE}/`
  if (!path.startsWith(coursePrefix)) return undefined
  const courseId = decodeURIComponent(path.slice(coursePrefix.length))
  for (const subject of subjects) {
    for (const chapter of subject.chapters) {
      if (chapter.courses.some((course) => course.id === courseId)) {
        return chapterBranch(subject.id, chapter.id)
      }
    }
  }
  return undefined
}
