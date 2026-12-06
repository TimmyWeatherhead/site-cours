/**
 * The pieces of text given to the voice one at a time: sentences, cut
 * between words when one is too long for the voice (Piper reads short
 * inputs best). A dot inside a number (3.5) or after a single letter
 * (p. 12) does not end a sentence.
 */
const SENTENCE = /[^.!?…]+(?:[.!?…]+|$)/g
/** A dot that does not end a sentence: after a single letter or between digits. */
const NOT_AN_END = /(?:^|\s)\p{L}\.$|\d\.$/u

export function sentences(text: string, maxLength: number): string[] {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (!flat) return []
  const pieces: string[] = []
  let current = ''
  for (const match of flat.matchAll(SENTENCE)) {
    current += match[0]
    const next = flat.slice((match.index ?? 0) + match[0].length)
    if (NOT_AN_END.test(current) && /^\S/.test(next)) continue
    if (NOT_AN_END.test(current.trimEnd()) && /^\s*\d/.test(next)) continue
    pieces.push(current.trim())
    current = ''
  }
  if (current.trim()) pieces.push(current.trim())
  return pieces.filter(Boolean).flatMap((piece) => cutBetweenWords(piece, maxLength))
}

function cutBetweenWords(sentence: string, maxLength: number): string[] {
  if (sentence.length <= maxLength) return [sentence]
  const parts: string[] = []
  let part = ''
  for (const word of sentence.split(' ')) {
    if (part && `${part} ${word}`.length > maxLength) {
      parts.push(part)
      part = word
    } else part = part ? `${part} ${word}` : word
  }
  if (part) parts.push(part)
  return parts
}
