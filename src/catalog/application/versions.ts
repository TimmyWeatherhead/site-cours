/**
 * Versions of a course (V05): the courses of its chapter with the same
 * `series`, easiest level first (lowest bound, in the catalog's level scale);
 * versions of the same level keep the chapter order. A level missing from
 * the scale comes after the known ones, a course without level last.
 * A course outside any series, or alone in its series, has no versions.
 */
import type { CourseSummaryDocument, LevelDocument } from './contentDocuments.ts'

/** @param chapterCourses the courses of the chapter, in catalog order. */
export function findVersions(
  chapterCourses: readonly CourseSummaryDocument[],
  courseId: string,
  levels: readonly LevelDocument[],
): CourseSummaryDocument[] {
  const series = chapterCourses.find((course) => course.id === courseId)?.series ?? null
  if (series === null) return []
  const versions = chapterCourses.filter((course) => course.series === series)
  if (versions.length < 2) return []

  const rank = (course: CourseSummaryDocument) => {
    if (course.level === null) return levels.length + 1
    const index = levels.findIndex((level) => level.id === course.level?.min)
    return index === -1 ? levels.length : index
  }
  // Array.prototype.sort is stable: equal ranks keep the chapter order.
  return versions.sort((a, b) => rank(a) - rank(b))
}
