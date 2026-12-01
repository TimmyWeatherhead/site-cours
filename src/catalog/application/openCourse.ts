/**
 * Visitor use case: open a course from its id, as found in its URL
 * (`/cours/informatique/python/poo`).
 *
 * The catalog gives the course's summary and where its content is; the
 * content is loaded only for a course that exists. Content written in a
 * format this version of the site cannot read gives `unsupported-format`,
 * so the page can ask to reload instead of showing a broken course.
 */
import {
  CONTENT_SCHEMA_VERSION,
  type CourseDocument,
  type CourseSummaryDocument,
} from './contentDocuments.ts'
import { findNeighbours, type Neighbours } from './neighbours.ts'
import type { ContentRepository } from './ports/contentRepository.ts'

export interface Place {
  readonly id: string
  readonly name: string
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
      }
    }
  }
  return { status: 'not-found' }
}
