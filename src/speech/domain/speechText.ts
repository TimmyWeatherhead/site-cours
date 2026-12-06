/**
 * The pieces of text given to the voice one at a time: sentences, cut
 * between words when one is too long for the voice (Piper reads short
 * inputs best). A dot inside a number (3.5) or after a single letter
 * (p. 12) does not end a sentence. Each piece knows where it sits in the
 * text (flattened: one space between words), so the page can light it up.
 */
const SENTENCE = /[^.!?…]+(?:[.!?…]+|$)/g
/** A dot that does not end a sentence: after a single letter or between digits. */
const NOT_AN_END = /(?:^|\s)\p{L}\.$|\d\.$/u

export interface TextPiece {
  readonly text: string
  /** Where the piece starts and ends in the flattened text. */
  readonly start: number
  readonly end: number
}

/** One space between words, none at the ends: the text the offsets refer to. */
export function flatText(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function sentences(text: string, maxLength: number): string[] {
  return sentencePieces(text, maxLength).map((piece) => piece.text)
}

export function sentencePieces(text: string, maxLength: number): TextPiece[] {
  const flat = flatText(text)
  if (!flat) return []
  const pieces: TextPiece[] = []
  let start = 0
  let end = 0
  for (const match of flat.matchAll(SENTENCE)) {
    end = (match.index ?? 0) + match[0].length
    const current = flat.slice(start, end)
    const next = flat.slice(end)
    if (NOT_AN_END.test(current) && /^\S/.test(next)) continue
    if (NOT_AN_END.test(current.trimEnd()) && /^\s*\d/.test(next)) continue
    pieces.push(trimmed(flat, start, end))
    start = end
  }
  if (start < flat.length) pieces.push(trimmed(flat, start, flat.length))
  return pieces.filter((piece) => piece.text).flatMap((piece) => cutBetweenWords(piece, maxLength))
}

function trimmed(flat: string, start: number, end: number): TextPiece {
  let from = start
  let to = end
  while (from < to && flat[from] === ' ') from++
  while (to > from && flat[to - 1] === ' ') to--
  return { text: flat.slice(from, to), start: from, end: to }
}

function cutBetweenWords(sentence: TextPiece, maxLength: number): TextPiece[] {
  if (sentence.text.length <= maxLength) return [sentence]
  const parts: TextPiece[] = []
  let from = 0
  let to = 0
  for (const word of sentence.text.split(' ')) {
    const wordEnd = sentence.text.indexOf(word, to === 0 ? 0 : to + 1) + word.length
    if (to > from && wordEnd - from > maxLength) {
      parts.push(part(sentence, from, to))
      from = wordEnd - word.length
    }
    to = wordEnd
  }
  if (to > from) parts.push(part(sentence, from, to))
  return parts
}

const part = (sentence: TextPiece, from: number, to: number): TextPiece => ({
  text: sentence.text.slice(from, to),
  start: sentence.start + from,
  end: sentence.start + to,
})
