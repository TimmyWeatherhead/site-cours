/**
 * The limit of the copies (asked by Timmy on 2026-12-13): a visitor may copy
 * a short quotation of a course, never a whole course. The selection stays
 * free (reading, translation, the voice of the device); only what reaches the
 * clipboard is limited, and it always carries the source of the course, as
 * the licence asks. The limit lives in config/protection.json.
 *
 * This slows down a copy and paste, nothing more: the text of the pages is
 * public, for search engines and screen readers.
 */

export interface LimitedCopy {
  /** What goes to the clipboard before the source. */
  readonly excerpt: string
  /** Words in the selection. */
  readonly words: number
  /** Whether words were left out. */
  readonly cut: boolean
}

/** Where the copied words come from, as the licence of the courses asks. */
export interface CopySource {
  readonly title: string
  readonly url: string
  readonly author?: string
  readonly licence?: string
}

const WORD = /\S+/g
const ELLIPSIS = ' …'

/** The first `maxWords` words of the selection, with its own spaces and line breaks. */
export function limitCopy(selected: string, maxWords: number): LimitedCopy {
  const text = selected.trim()
  const ends = [...text.matchAll(WORD)].map((match) => match.index + match[0].length)
  if (ends.length <= maxWords) return { excerpt: text, words: ends.length, cut: false }
  return {
    excerpt: text.slice(0, ends[maxWords - 1]) + ELLIPSIS,
    words: ends.length,
    cut: true,
  }
}

/** « Source : « title », author, url, licence … », without what is unknown. */
export function sourceLine({ title, url, author, licence }: CopySource): string {
  const parts = [
    `« ${title} »`,
    author,
    url,
    licence === undefined ? undefined : `licence ${licence}`,
  ]
  return `Source : ${parts.filter((part) => part !== undefined && part !== '').join(', ')}`
}

export function withSource(excerpt: string, source: string): string {
  return `${excerpt}\n\n${source}`
}
