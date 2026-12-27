/**
 * The catalog seen from one school year: only the courses written for it
 * (`classe` of the course), in the order of the catalog, without the chapters
 * and subjects left empty. A guide or a course without a single year is found
 * under every year only (use cases C1 to C6 validated by Timmy on 2026-12-26).
 */
import type {
  CatalogDocument,
  ChapterDocument,
  GradeDocument,
  SubjectDocument,
} from './contentDocuments.ts'
import { countCourses } from './filterCatalog.ts'

/** A school year the visitor can choose, with its number of courses. */
export interface GradeChoice extends GradeDocument {
  readonly courseCount: number
}

/** The years that have at least one course, easiest first. */
export function gradeChoices(catalog: CatalogDocument): readonly GradeChoice[] {
  return (catalog.grades ?? []).flatMap((grade) => {
    const courseCount = coursesOfGrade(catalog.subjects, grade.id).reduce(
      (total, subject) => total + countCourses(subject),
      0,
    )
    return courseCount > 0 ? [{ ...grade, courseCount }] : []
  })
}

/** The years of one subject, for its page; the year shown stays there even without any course. */
export function subjectGradeChoices(
  catalog: CatalogDocument,
  subject: SubjectDocument,
  shownGradeId: string | undefined,
): readonly GradeChoice[] {
  const inSubject = gradeChoices({ ...catalog, subjects: [subject] })
  return gradeChoices(catalog).flatMap((choice) => {
    const found = inSubject.find(({ id }) => id === choice.id)
    if (found) return [found]
    return choice.id === shownGradeId ? [{ ...choice, courseCount: 0 }] : []
  })
}

/** Title of the list of the courses of one school year: « Cours de Terminale ». */
export function gradeTitle(gradeName: string): string {
  return `Cours de ${gradeName}`
}

export function coursesOfGrade(
  subjects: readonly SubjectDocument[],
  gradeId: string,
): readonly SubjectDocument[] {
  return subjects.flatMap((subject) => {
    const chapters = subject.chapters.flatMap((chapter): ChapterDocument[] => {
      const courses = chapter.courses.filter((course) => course.grade === gradeId)
      return courses.length > 0 ? [{ ...chapter, courses }] : []
    })
    return chapters.length > 0 ? [{ ...subject, chapters }] : []
  })
}

/**
 * The year a list of courses shows: the one of the address when there is one
 * (a shared link), else the one the visitor chose. A year without any course,
 * or unknown, shows every course.
 */
export function shownGrade(
  choices: readonly GradeChoice[],
  addressGradeId: string | undefined,
  chosenGradeId: string | null,
): GradeChoice | undefined {
  const asked = addressGradeId ?? chosenGradeId
  return choices.find((choice) => choice.id === asked)
}
