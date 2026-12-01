/**
 * Port: turns the Markdown body of a course into HTML at build time.
 * The application layer only knows this interface; the markdown-it
 * implementation lives in the infrastructure layer.
 */

/** One heading of the course, for the table of contents. */
export interface TocEntry {
  /** Number computed by the site, e.g. "2.3" (never written in the Markdown). */
  readonly number: string
  /** Unique anchor of the heading in the page, e.g. "les-classes". */
  readonly anchor: string
  /** Plain text of the heading. */
  readonly text: string
  /** 1 for a `#` heading of the body, 2 for `##`, and so on. */
  readonly depth: number
}

export type RenderWarningCode = 'heading-level-skip'

export interface RenderWarning {
  readonly code: RenderWarningCode
  /** 1-based line number in the course file. */
  readonly line: number
  readonly detail: string
}

export interface RenderedCourse {
  readonly html: string
  readonly toc: readonly TocEntry[]
  readonly warnings: readonly RenderWarning[]
}

export interface MarkdownRenderer {
  /**
   * @param body Markdown text after the front matter.
   * @param firstLine 1-based line number of the body's first line in the file,
   *   so that warnings point to the right line.
   */
  render(body: string, firstLine?: number): RenderedCourse
}
