/**
 * The reading guide written by the build (`reading.json`): the school years,
 * for each published course its year, its prerequisites and its reading time,
 * and the shared glossary. The course page reads it to adapt a course to the
 * year chosen by the visitor (reading levels B + C).
 */
import type { GlossaryEntry } from '../domain/glossary.ts'
import {
  findGrade,
  readableGrades,
  readerRankWithin,
  type Grade,
  type GradeScale,
} from '../domain/grades.ts'
import { LOWEST_READING_OFFSET } from '../domain/readingRules.ts'
import type { GuideCourse } from '../domain/readingPath.ts'
import { readingMinutesFor, speedFor, type ReadingSettings } from '../domain/readingSpeed.ts'

export const READING_GUIDE_FILE = 'reading.json'
const SCHEMA_VERSION = 1

/** A course of the guide: its reading time at its own year, and its words to time it at another. */
export interface GuideCourseEntry extends GuideCourse {
  /** Words as read, code counted with its slowdown (readingTime.ts). */
  readonly words: number
}

export interface ReadingGuideDocument {
  readonly schemaVersion: number
  readonly grades: readonly Grade[]
  /** Paces of reading and time to think (config/site.json). */
  readonly reading: ReadingSettings
  readonly courses: Readonly<Record<string, GuideCourseEntry>>
  readonly glossary: readonly GlossaryEntry[]
}

export interface GuideCourseInput {
  readonly id: string
  readonly title: string
  /** School year as written in the course, if any. */
  readonly grade?: string
  /** Ids of the courses to read before. */
  readonly prerequisites: readonly string[]
  readonly words: number
}

export function toReadingGuideDocument(input: {
  scale: GradeScale
  reading: ReadingSettings
  courses: readonly GuideCourseInput[]
  glossary: readonly GlossaryEntry[]
}): {
  document: ReadingGuideDocument
  unknownGrades: { courseId: string; grade: string }[]
} {
  const unknownGrades: { courseId: string; grade: string }[] = []
  const courses: Record<string, GuideCourseEntry> = {}
  for (const course of input.courses) {
    const grade = course.grade === undefined ? undefined : findGrade(input.scale, course.grade)
    if (course.grade !== undefined && grade === undefined) {
      unknownGrades.push({ courseId: course.id, grade: course.grade })
    }
    courses[course.id] = {
      title: course.title,
      gradeRank: grade?.rank ?? null,
      prerequisites: course.prerequisites,
      words: course.words,
      minutes: readingMinutesFor(
        course.words,
        speedFor(grade?.name, input.scale, input.reading),
        input.reading.reflectionMargin,
      ),
    }
  }
  return {
    document: {
      schemaVersion: SCHEMA_VERSION,
      grades: input.scale.grades,
      reading: input.reading,
      courses,
      glossary: input.glossary,
    },
    unknownGrades,
  }
}

/**
 * The courses timed at the pace of a reader of the school year `gradeId`,
 * the time to think included; unchanged for a reader without a year.
 */
export function atReaderPace(
  guide: ReadingGuideDocument,
  gradeId: string | undefined,
): Readonly<Record<string, GuideCourseEntry>> {
  const reader = guide.grades.find((grade) => grade.id === gradeId)
  if (reader === undefined) return guide.courses
  const scale = { grades: guide.grades }
  const pace = speedFor(reader.name, scale, guide.reading)
  return Object.fromEntries(
    Object.entries(guide.courses).map(([id, course]) => [
      id,
      { ...course, minutes: readingMinutesFor(course.words, pace, guide.reading.reflectionMargin) },
    ]),
  )
}

/**
 * Whether « Lire au niveau » has anything to offer for a course: only a course
 * written for a year after the first one can be read at an easier year.
 */
export function hasReadingLevels(guide: ReadingGuideDocument, courseId: string): boolean {
  const rank = guide.courses[courseId]?.gradeRank
  return rank !== null && rank !== undefined && rank > 0
}

/** What « Lire au niveau » offers for one course, and the year it is read at. */
export interface ReadingChoices {
  /** Easier years offered, easiest first (two at most, before the course). */
  readonly easier: readonly Grade[]
  /** Year of the course, the default choice; none for a course without a year. */
  readonly course: Grade | undefined
  /** Easier year the course is read at; none when read at its own year. */
  readonly reader: Grade | undefined
  /** Rank of the year the course is read at; none for a course without a year. */
  readonly readerRank: number | undefined
}

/**
 * The years « Lire au niveau » lists for a course: its own year and the years
 * its adapted passages are written for (LOWEST_READING_OFFSET before it). The
 * year chosen by the reader on another course is brought into that range.
 */
export function readingChoices(
  guide: ReadingGuideDocument,
  courseId: string,
  readerGradeId: string | undefined,
): ReadingChoices {
  const courseRank = guide.courses[courseId]?.gradeRank
  const offered =
    courseRank === null || courseRank === undefined
      ? []
      : readableGrades({ grades: guide.grades }, courseRank, LOWEST_READING_OFFSET)
  const course = offered[offered.length - 1]
  const lowest = offered[0]
  if (course === undefined || lowest === undefined) {
    return { easier: [], course: undefined, reader: undefined, readerRank: undefined }
  }
  const chosen = guide.grades.find((grade) => grade.id === readerGradeId)
  const readerRank = readerRankWithin({ lowest: lowest.rank, highest: course.rank }, chosen?.rank)
  return {
    easier: offered.slice(0, -1),
    course,
    reader: readerRank < course.rank ? guide.grades[readerRank] : undefined,
    readerRank,
  }
}
