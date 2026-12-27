/**
 * Not every page of the catalog is a course. Each subject also has the pages
 * of its path (`mathematiques/parcours/`: how to use it, progressions, the
 * directory of resources) and its tip sheets (`mathematiques/tips/`). They
 * read like courses but teach no notion of their own, so what belongs to a
 * course only, like « $ Les mots du cours », stays off them (asked by Timmy
 * on 2026-12-06).
 */

/** Id of the chapter folder that holds the path of a subject (`mathematiques/parcours/`). */
export const PATH_CHAPTER_ID = 'parcours'
/** Id of the chapter folder that holds the tip sheets of a subject (`mathematiques/tips/`). */
export const TIPS_CHAPTER_ID = 'tips'

const NOT_LESSONS: ReadonlySet<string> = new Set([PATH_CHAPTER_ID, TIPS_CHAPTER_ID])

/** Whether the pages of this chapter are courses. */
export function isLesson(chapterId: string): boolean {
  return !NOT_LESSONS.has(chapterId)
}

/** The subjects of the page « Parcours »: those with a path page or with courses to put in order. */
export function subjectsWithPath<S extends { chapters: readonly { id: string }[] }>(
  subjects: readonly S[],
): S[] {
  return subjects.filter((subject) =>
    subject.chapters.some((chapter) => chapter.id === PATH_CHAPTER_ID || isLesson(chapter.id)),
  )
}
