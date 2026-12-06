/**
 * Courses to read before a course (reading levels, proposal C), as the author
 * already writes them in the header of the course:
 *   > **Fil rouge 1** · **Vient de** : [intégrales](integrales.md), [dérivées](derivees.md) · **Sert à** : …
 * The links after the bold label « Vient de », up to the next bold label or the
 * end of the line, are the prerequisites. They are returned as written; the
 * build resolves them to course ids.
 */
import { PREREQUISITES_LABEL } from './readingRules.ts'

const LINK_TARGET = /\]\(([^)\s]+)\)/g
const NEXT_BOLD_LABEL = /\*\*[^*]+\*\*/

export function prerequisiteLinks(body: string): string[] {
  const label = `**${PREREQUISITES_LABEL}**`
  const line = body.split('\n').find((candidate) => candidate.includes(label))
  if (line === undefined) return []
  const after = line.slice(line.indexOf(label) + label.length)
  const end = after.search(NEXT_BOLD_LABEL)
  const segment = end === -1 ? after : after.slice(0, end)
  return [...segment.matchAll(LINK_TARGET)].flatMap((match) => (match[1] ? [match[1]] : []))
}
