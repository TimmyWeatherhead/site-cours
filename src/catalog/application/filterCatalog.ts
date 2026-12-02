/**
 * The catalog seen through the filter of the side bar: only the courses
 * whose title, tags, chapter or subject hold every word typed, without
 * minding case or accents. A blank filter keeps the whole catalog.
 */
import type { ChapterDocument, SubjectDocument } from './contentDocuments.ts'

/** Number of courses of a subject, all its chapters together. */
export function countCourses(subject: SubjectDocument): number {
  return subject.chapters.reduce((total, chapter) => total + chapter.courses.length, 0)
}

export function filterSubjects(
  subjects: readonly SubjectDocument[],
  filter: string,
): readonly SubjectDocument[] {
  const words = fold(filter).split(/\s+/).filter(Boolean)
  if (words.length === 0) return subjects
  return subjects.flatMap((subject) => {
    const chapters = subject.chapters.flatMap((chapter): ChapterDocument[] => {
      const courses = chapter.courses.filter((course) => {
        const text = fold([subject.name, chapter.name, course.title, ...course.tags].join(' '))
        return words.every((word) => text.includes(word))
      })
      return courses.length > 0 ? [{ ...chapter, courses }] : []
    })
    return chapters.length > 0 ? [{ ...subject, chapters }] : []
  })
}

/** Lower case, without accents. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}
