/**
 * A publication of the site as « Nouveautés » compares it (package
 * `nouveautes`): its courses, its paths and the commit of its code.
 */
import type { NewsItem, Publication } from 'nouveautes/publication'

/** The publication online, in the content folder, written by the build. */
export const PUBLICATION_FILE = 'version.json'

/** A course as a publication lists it. */
export interface PublishedCourse {
  readonly id: string
  readonly title: string
  /** Date of its last change (last commit), or null when unknown. */
  readonly updatedAt: string | null
  /** True for a chapter « Parcours », false for a course. */
  readonly path: boolean
}

/** The kinds of news of the site. */
export const COURSE_NEWS = 'course'
export const PATH_NEWS = 'path'

const toNewsItem = (course: PublishedCourse): NewsItem => ({
  id: course.id,
  type: course.path ? PATH_NEWS : COURSE_NEWS,
  title: course.title,
  revision: course.updatedAt,
})

export function toPublication(input: {
  /** ISO date of the build: a course written before the last one, but sent after it, is news too. */
  readonly builtAt: string
  /** Last commit of the code of the site. */
  readonly commit: string
  readonly courses: readonly PublishedCourse[]
}): Publication {
  return {
    version: Date.parse(input.builtAt),
    app: input.commit,
    items: input.courses.map(toNewsItem),
  }
}
