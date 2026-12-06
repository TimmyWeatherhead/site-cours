/**
 * Reading time of a course (7B), shown under its title: the words of its
 * text at 200 words a minute, and the words of its code blocks at half that
 * pace, since code is read more slowly. Never less than one minute.
 */
const WORDS_PER_MINUTE = 200
const CODE_SLOWDOWN = 2

export interface ReadableText {
  readonly text: string
  readonly code: string
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length

/** Words of a course as read: each word of code counts as many as it slows the reader. */
export function readingWords(sections: readonly ReadableText[]): number {
  let words = 0
  for (const section of sections) {
    words += countWords(section.text) + countWords(section.code) * CODE_SLOWDOWN
  }
  return words
}

export function readingMinutes(sections: readonly ReadableText[]): number {
  return Math.max(1, Math.round(readingWords(sections) / WORDS_PER_MINUTE))
}
