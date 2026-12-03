/**
 * Visitor use case: open a course from its id, as found in its URL
 * (`/cours/informatique/python/poo`).
 *
 * The catalog gives the course's summary and where its content is; the
 * content is loaded only for a course that exists. Content written in a
 * format this version of the site cannot read gives `unsupported-format`,
 * so the page can ask to reload instead of showing a broken course.
 * The course's levels are named from the catalog's level scale; a level
 * missing from the scale keeps its id (tolerant reading).
 */
import {
  CONTENT_SCHEMA_VERSION,
  type CatalogDocument,
  type CourseDocument,
  type CourseSummaryDocument,
} from './contentDocuments.ts'
import { findNeighbours, type Neighbours } from './neighbours.ts'
import type { ContentRepository } from './ports/contentRepository.ts'
import { findVersions } from './versions.ts'

export interface Place {
  readonly id: string
  readonly name: string
}

/** Names of the easiest and hardest levels of a course; equal for a single level. */
export interface LevelNames {
  readonly from: string
  readonly to: string
}

/** One version of the course (V05), with its level names. */
export interface CourseVersion {
  readonly course: CourseSummaryDocument
  readonly level: LevelNames | null
}

export type OpenCourseResult =
  | {
      readonly status: 'found'
      readonly subject: Place
      readonly chapter: Place
      readonly summary: CourseSummaryDocument
      readonly document: CourseDocument
      /** Courses to offer at the end of this one (V17). */
      readonly neighbours: Neighbours
      /** Level range of the course, by name (2-3); null when it has none. */
      readonly level: LevelNames | null
      /** Versions of the course, itself included (V05); empty when it has none. */
      readonly versions: readonly CourseVersion[]
    }
  | { readonly status: 'not-found' }
  | { readonly status: 'unsupported-format' }

export async function openCourse(
  repository: ContentRepository,
  courseId: string,
): Promise<OpenCourseResult> {
  const catalog = await repository.loadCatalog()
  if (catalog.schemaVersion !== CONTENT_SCHEMA_VERSION) return { status: 'unsupported-format' }

  for (const subject of catalog.subjects) {
    for (const chapter of subject.chapters) {
      const summary = chapter.courses.find((course) => course.id === courseId)
      if (summary === undefined) continue

      const document = await repository.loadCourse(summary.contentPath)
      if (document.schemaVersion !== CONTENT_SCHEMA_VERSION) {
        return { status: 'unsupported-format' }
      }
      return {
        status: 'found',
        subject: { id: subject.id, name: subject.name },
        chapter: { id: chapter.id, name: chapter.name },
        summary,
        document,
        neighbours: findNeighbours(chapter.courses, courseId),
        level: levelNames(catalog, summary),
        versions: findVersions(chapter.courses, courseId, catalog.levels).map((course) => ({
          course,
          level: levelNames(catalog, course),
        })),
      }
    }
  }
  return { status: 'not-found' }
}

export function levelNames(
  catalog: CatalogDocument,
  course: CourseSummaryDocument,
): LevelNames | null {
  if (course.level === null) return null
  const nameOf = (id: string) => catalog.levels.find((level) => level.id === id)?.label ?? id
  return { from: nameOf(course.level.min), to: nameOf(course.level.max) }
}
