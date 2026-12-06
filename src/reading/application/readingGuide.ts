/**
 * The reading guide written by the build (`reading.json`): the school years,
 * for each published course its year, its prerequisites and its reading time,
 * and the shared glossary. The course page reads it to adapt a course to the
 * year chosen by the visitor (reading levels B + C).
 */
import type { GlossaryEntry } from '../domain/glossary.ts'
import { findGrade, type Grade, type GradeScale } from '../domain/grades.ts'
import type { GuideCourse } from '../domain/readingPath.ts'

export const READING_GUIDE_FILE = 'reading.json'
const SCHEMA_VERSION = 1

export interface ReadingGuideDocument {
  readonly schemaVersion: number
  readonly grades: readonly Grade[]
  readonly courses: Readonly<Record<string, GuideCourse>>
  readonly glossary: readonly GlossaryEntry[]
}

export interface GuideCourseInput {
  readonly id: string
  readonly title: string
  /** School year as written in the course, if any. */
  readonly grade?: string
  /** Ids of the courses to read before. */
  readonly prerequisites: readonly string[]
  readonly minutes: number
}

export function toReadingGuideDocument(input: {
  scale: GradeScale
  courses: readonly GuideCourseInput[]
  glossary: readonly GlossaryEntry[]
}): {
  document: ReadingGuideDocument
  unknownGrades: { courseId: string; grade: string }[]
} {
  const unknownGrades: { courseId: string; grade: string }[] = []
  const courses: Record<string, GuideCourse> = {}
  for (const course of input.courses) {
    const grade = course.grade === undefined ? undefined : findGrade(input.scale, course.grade)
    if (course.grade !== undefined && grade === undefined) {
      unknownGrades.push({ courseId: course.id, grade: course.grade })
    }
    courses[course.id] = {
      title: course.title,
      gradeRank: grade?.rank ?? null,
      prerequisites: course.prerequisites,
      minutes: course.minutes,
    }
  }
  return {
    document: {
      schemaVersion: SCHEMA_VERSION,
      grades: input.scale.grades,
      courses,
      glossary: input.glossary,
    },
    unknownGrades,
  }
}
