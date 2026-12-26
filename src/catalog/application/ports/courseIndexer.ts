/**
 * Port: another index of the published courses, made while the build renders
 * them (the exercises, listed by the exercises context). The catalog does not
 * know what it holds: it shows it each course, then writes its file.
 */
import type { RenderedCourse } from './markdownRenderer.ts'

export interface CourseIndexer {
  /** Name of the file, at the root of the content folder. */
  readonly file: string
  readCourse(courseId: string, rendered: Pick<RenderedCourse, 'html' | 'toc'>): void
  document(): unknown
}
