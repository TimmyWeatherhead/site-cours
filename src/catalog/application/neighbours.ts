/**
 * Courses offered at the end of a course (V17), written from the catalog
 * alone: the previous and the next course in the order of its chapter, then
 * the other courses of the chapter, in that order, without repeating them.
 */
import type { CourseSummaryDocument } from './contentDocuments.ts'

export interface Neighbours {
  readonly previous: CourseSummaryDocument | null
  readonly next: CourseSummaryDocument | null
  readonly others: readonly CourseSummaryDocument[]
}

/** @param chapterCourses the courses of the chapter, in catalog order. */
export function findNeighbours(
  chapterCourses: readonly CourseSummaryDocument[],
  courseId: string,
): Neighbours {
  const index = chapterCourses.findIndex((course) => course.id === courseId)
  const previous = index > 0 ? (chapterCourses[index - 1] ?? null) : null
  const next = index >= 0 ? (chapterCourses[index + 1] ?? null) : null
  const others = chapterCourses.filter(
    (course) => course.id !== courseId && course !== previous && course !== next,
  )
  return { previous, next, others }
}
