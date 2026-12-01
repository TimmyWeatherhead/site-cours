/**
 * Assembly of the catalog: subjects, then chapters, then courses, each level
 * sorted by `ordre` then name. A pure function: the courses and folder
 * metadata are read beforehand (readCourse, readFolderMetadata), so it is
 * tested with objects in memory, without files.
 *
 * - A course goes where locateCourse places it; a course it cannot place
 *   (at the root) is left out. Drafts are left out silently.
 * - A folder's display name is the `nom` of its index.md, else derived from
 *   the folder (`derived-name` warning, to suggest adding `nom`). A chapter
 *   named like its subject because the course has a single folder takes the
 *   subject's name.
 * - The catalog knows no subject, chapter, level or tag: all comes from input.
 */
import type { Course } from './course'
import { displayNameFromSlug } from './displayName'
import type { FolderMetadata } from './folderMetadata'
import type { Level, LevelScale } from './levels'
import { locateCourse, type LocationWarning } from './location'
import { optional } from './optional'
import { compareByOrderThenName } from './ordering'

export interface CatalogInput {
  /** Courses read from the content directory, with their path relative to it. */
  readonly courses: readonly { readonly path: string; readonly course: Course }[]
  /** Folder metadata by folder path of slugs: `informatique`, `informatique/python`. */
  readonly folders: ReadonlyMap<string, FolderMetadata>
  readonly levels: LevelScale
}

/** A published course: its full id is `subject/chapter/file`, used in the URL. */
export interface CourseEntry extends Omit<Course, 'subject' | 'chapter' | 'draft'> {
  readonly path: string
}

export interface Chapter {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly order?: number
  readonly courses: readonly CourseEntry[]
}

export interface Subject {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly order?: number
  readonly chapters: readonly Chapter[]
}

export interface Catalog {
  readonly levels: readonly Level[]
  readonly subjects: readonly Subject[]
}

export interface CatalogWarning {
  /** File or folder concerned, relative to the content directory. */
  readonly file: string
  readonly code: LocationWarning['code'] | 'derived-name'
  readonly line: number
  readonly detail: string
}

export function assembleCatalog(input: CatalogInput): {
  catalog: Catalog
  warnings: CatalogWarning[]
} {
  const warnings: CatalogWarning[] = []
  const tree = new Map<string, Map<string, CourseEntry[]>>()

  for (const { path, course } of input.courses) {
    if (course.draft) continue
    const { location, warnings: locationWarnings } = locateCourse(path, course)
    warnings.push(...locationWarnings.map((warning) => ({ file: path, ...warning })))
    if (!location) continue

    const { subject: subjectId, chapter: chapterId } = location
    const { subject: _subject, chapter: _chapter, draft: _draft, ...published } = course
    const chapters = tree.get(subjectId) ?? new Map<string, CourseEntry[]>()
    tree.set(subjectId, chapters)
    const courses = chapters.get(chapterId) ?? []
    chapters.set(chapterId, courses)
    courses.push({ ...published, id: `${subjectId}/${chapterId}/${course.id}`, path })
  }

  const folder = (key: string, id: string, fallbackName?: string) => {
    const metadata = input.folders.get(key) ?? {}
    let name = metadata.name ?? fallbackName
    if (name === undefined) {
      name = displayNameFromSlug(id)
      warnings.push({ file: key, code: 'derived-name', line: 1, detail: name })
    }
    return {
      id,
      name,
      ...optional('description', metadata.description),
      ...optional('order', metadata.order),
    }
  }

  const subjects: Subject[] = [...tree].map(([subjectId, chapters]) => {
    const subject = folder(subjectId, subjectId)
    return {
      ...subject,
      chapters: [...chapters]
        .map(([chapterId, courses]) => {
          const key = `${subjectId}/${chapterId}`
          const sameAsSubject = chapterId === subjectId && !input.folders.has(key)
          return {
            ...folder(key, chapterId, sameAsSubject ? subject.name : undefined),
            courses: courses
              .map((entry) => ({ entry, sortKey: { ...entry, name: entry.title } }))
              .sort((a, b) => compareByOrderThenName(a.sortKey, b.sortKey))
              .map(({ entry }) => entry),
          }
        })
        .sort(compareByOrderThenName),
    }
  })

  return {
    catalog: { levels: input.levels.levels, subjects: subjects.sort(compareByOrderThenName) },
    warnings,
  }
}
