/**
 * Port: turns the Markdown body of a course into HTML at build time.
 * The application layer only knows this interface; the markdown-it
 * implementation lives in the infrastructure layer.
 */
import type { OfficialSource } from '../../../sources/domain/officialSources.ts'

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

export type RenderWarningCode =
  | 'heading-level-skip'
  | 'empty-alt-text'
  | 'unresolved-link'
  | 'invalid-math'
  | 'unlinked-official-source'

export interface RenderWarning {
  readonly code: RenderWarningCode
  /** 1-based line number in the course file. */
  readonly line: number
  readonly detail: string
}

/** A local image the page uses, as written in the Markdown. */
export interface ImageReference {
  readonly source: string
  /** 1-based line number in the course file. */
  readonly line: number
}

/** Plain text of one section of the course, for the search index. */
export interface SectionText {
  /** Anchor of the section's heading; null for the text before the first heading. */
  readonly anchor: string | null
  /** Plain text of the heading; null for the text before the first heading. */
  readonly heading: string | null
  /** Plain text of the section, without its code blocks or markup, on one line. */
  readonly text: string
  /** Text of the section's code blocks, on one line: searched, never shown as an excerpt. */
  readonly code: string
}

export interface RenderedCourse {
  readonly html: string
  readonly toc: readonly TocEntry[]
  /** Sections of the course in reading order, for the search index. */
  readonly sections: readonly SectionText[]
  /** Local images rewritten by `resolveImage`, to check and copy. */
  readonly images: readonly ImageReference[]
  readonly warnings: readonly RenderWarning[]
}

/** How the build wants images and links of this course to be rewritten. */
export interface RenderContext {
  /** Published path of a local image, or undefined to leave the source as it is. */
  readonly resolveImage?: (source: string) => string | undefined
  /**
   * New target of a link, `unresolved` for a link to a missing course (kept
   * as written, with a warning), or undefined to leave it as it is.
   */
  readonly resolveLink?: (href: string) => string | 'unresolved' | undefined
  /**
   * Official texts of the registry: each one cited in the « Programme
   * officiel » line gets a link icon. Without it, nothing is linked.
   */
  readonly officialSources?: readonly OfficialSource[]
}

export interface MarkdownRenderer {
  /**
   * @param body Markdown text after the front matter.
   * @param firstLine 1-based line number of the body's first line in the file,
   *   so that warnings point to the right line.
   * @param context rewriting of images and links; nothing is rewritten without it.
   */
  render(body: string, firstLine?: number, context?: RenderContext): RenderedCourse
}
