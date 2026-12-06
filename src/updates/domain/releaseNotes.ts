/**
 * What changed on the site between two of its publications (« Nouveautés »,
 * choice B): the courses and paths added or updated, and whether the site
 * itself (its code) changed. The installed application shows it to the
 * visitor before it updates.
 */

/** A course as a publication lists it. */
export interface PublishedCourse {
  readonly id: string
  readonly title: string
  /** Date of its last change (last commit), or null when unknown. */
  readonly updatedAt: string | null
  /** True for a chapter « Parcours », false for a course. */
  readonly path: boolean
}

/** One publication of the site (`content/version.json`). */
export interface SiteVersion {
  /** Changes whenever anything below changes. */
  readonly version: string
  /** The code of the site: its last commit and its date. */
  readonly site: { readonly commit: string; readonly date: string | null }
  readonly courses: readonly PublishedCourse[]
}

export interface CourseChange {
  readonly id: string
  readonly title: string
  readonly path: boolean
  readonly change: 'added' | 'updated'
}

export interface ReleaseNotes {
  /** New courses first, then the courses updated, each in the order of the site. */
  readonly courses: readonly CourseChange[]
  /** The code of the site changed (a new look, a new feature, a fix). */
  readonly site: boolean
  /** Number of lines to announce, for the badge of the application. */
  readonly count: number
}

export function changesBetween(older: SiteVersion, newer: SiteVersion): ReleaseNotes {
  const known = new Map(older.courses.map((course) => [course.id, course]))
  const change = (course: PublishedCourse, kind: CourseChange['change']): CourseChange => ({
    id: course.id,
    title: course.title,
    path: course.path,
    change: kind,
  })
  const added = newer.courses.filter((course) => !known.has(course.id))
  const updated = newer.courses.filter((course) => {
    const previous = known.get(course.id)
    return previous !== undefined && previous.updatedAt !== course.updatedAt
  })
  const courses = [
    ...added.map((course) => change(course, 'added')),
    ...updated.map((course) => change(course, 'updated')),
  ]
  const site = older.site.commit !== newer.site.commit
  return { courses, site, count: courses.length + (site ? 1 : 0) }
}
