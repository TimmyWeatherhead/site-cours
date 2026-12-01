/**
 * Where a course goes in the catalog: its subject and its chapter.
 *
 * By default they are the two folders of its path in the content directory
 * (`informatique/python/poo.md`). The `matiere` and `chapitre` fields of the
 * front matter replace them. Folders and fields are turned into slugs.
 *
 * A course that is not exactly two folders deep stays published when it can
 * be placed, with an `unexpected-depth` warning: with one folder, its chapter
 * is named like its subject; deeper, the first two folders count.
 * A course at the root of the content directory is never placed, even with
 * `matiere`: it is left out of the site with a `course-at-root` error.
 */
import { slugify } from './slug.ts'

export interface CourseLocation {
  /** Slug of the subject, e.g. `informatique`. */
  readonly subject: string
  /** Slug of the chapter, e.g. `python`. */
  readonly chapter: string
}

export interface LocationWarning {
  /** `course-at-root` is an error: the course is left out of the site. */
  readonly code: 'unexpected-depth' | 'course-at-root'
  readonly line: number
  /** Path of the course, relative to the content directory. */
  readonly detail: string
}

const EXPECTED_DEPTH = 2
const PATH_SEPARATOR = /[\\/]/

export function locateCourse(
  relativePath: string,
  overrides: { readonly subject?: string; readonly chapter?: string },
): { location: CourseLocation | undefined; warnings: LocationWarning[] } {
  const folders = relativePath.split(PATH_SEPARATOR).slice(0, -1).map(slugify)
  if (folders.length === 0) {
    return {
      location: undefined,
      warnings: [{ code: 'course-at-root', line: 1, detail: relativePath }],
    }
  }
  const subject = slugOrUndefined(overrides.subject) ?? folders[0]
  const chapter = slugOrUndefined(overrides.chapter) ?? folders[1] ?? subject

  const placedByFields = overrides.subject !== undefined && overrides.chapter !== undefined
  const warnings: LocationWarning[] =
    folders.length === EXPECTED_DEPTH || placedByFields
      ? []
      : [{ code: 'unexpected-depth', line: 1, detail: relativePath }]

  const location = subject === undefined || chapter === undefined ? undefined : { subject, chapter }
  return { location, warnings }
}

function slugOrUndefined(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  return slugify(value) || undefined
}
