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
 * - Courses of a chapter with the same `serie` are versions of one course,
 *   listed by level (lowest bound) then order. A series is local to its
 *   chapter: the same series in another chapter is another series, with a
 *   `series-across-chapters` warning.
 * - Two courses with the same id: the second gets `-2` (`-3`...), with a
 *   `duplicate-course-id` warning.
 * - The catalog knows no subject, chapter, level or tag: all comes from input.
 */
import type { Course } from './course.ts'
import { displayNameFromSlug } from './displayName.ts'
import type { FolderMetadata } from './folderMetadata.ts'
import type { Level, LevelScale } from './levels.ts'
import { locateCourse, type LocationWarning } from './location.ts'
import { optional } from './optional.ts'
import { compareByOrderThenName } from './ordering.ts'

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

/** Versions of one course within a chapter, easiest first. */
export interface Series {
  readonly id: string
  readonly courseIds: readonly string[]
}

export interface Chapter {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly order?: number
  readonly courses: readonly CourseEntry[]
  readonly series: readonly Series[]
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
  readonly code:
    LocationWarning['code'] | 'derived-name' | 'duplicate-course-id' | 'series-across-chapters'
  readonly line: number
  readonly detail: string
}

export function assembleCatalog(input: CatalogInput): {
  catalog: Catalog
  warnings: CatalogWarning[]
} {
  const warnings: CatalogWarning[] = []
  const tree = new Map<string, Map<string, CourseEntry[]>>()
  const usedIds = new Set<string>()
  const seriesChapter = new Map<string, string>()
  const seriesWarned = new Set<string>()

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
    const id = uniqueId(`${subjectId}/${chapterId}/${course.id}`, usedIds)
    if (id.duplicate) {
      warnings.push({ file: path, code: 'duplicate-course-id', line: 1, detail: id.wanted })
    }
    if (course.series !== undefined) {
      const chapterKey = `${subjectId}/${chapterId}`
      const home = seriesChapter.get(course.series) ?? chapterKey
      seriesChapter.set(course.series, home)
      const warnKey = `${course.series}|${chapterKey}`
      if (home !== chapterKey && !seriesWarned.has(warnKey)) {
        seriesWarned.add(warnKey)
        warnings.push({
          file: path,
          code: 'series-across-chapters',
          line: 1,
          detail: course.series,
        })
      }
    }
    courses.push({ ...published, id: id.value, path })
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
          const sorted = courses
            .map((entry) => ({ entry, sortKey: { ...entry, name: entry.title } }))
            .sort((a, b) => compareByOrderThenName(a.sortKey, b.sortKey))
            .map(({ entry }) => entry)
          return {
            ...folder(key, chapterId, sameAsSubject ? subject.name : undefined),
            courses: sorted,
            series: groupSeries(sorted),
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

function uniqueId(
  wanted: string,
  used: Set<string>,
): { value: string; wanted: string; duplicate: boolean } {
  let value = wanted
  for (let suffix = 2; used.has(value); suffix++) value = `${wanted}-${suffix}`
  used.add(value)
  return { value, wanted, duplicate: value !== wanted }
}

/** Series of a chapter, by id; in each, courses by lowest level, then order and title. */
function groupSeries(courses: readonly CourseEntry[]): Series[] {
  const bySeries = new Map<string, CourseEntry[]>()
  for (const course of courses) {
    if (course.series === undefined) continue
    bySeries.set(course.series, [...(bySeries.get(course.series) ?? []), course])
  }
  const lowestRank = (course: CourseEntry) => course.level?.from.rank ?? Number.MAX_SAFE_INTEGER
  return [...bySeries]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([id, members]) => ({
      id,
      // Stable sort: courses are already ordered by order then title.
      courseIds: [...members].sort((a, b) => lowestRank(a) - lowestRank(b)).map((c) => c.id),
    }))
}
