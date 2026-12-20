/**
 * The reference of a course: its stable id in Timmy's catalogue, such as
 * `Timmy-RDM-BAS-HMOD-001`, asked for in a search in full or in part
 * (`RDM-BAS`, `rdm bas hmod`), without minding case. The parts asked follow
 * one another in the reference, and the last one may be unfinished. A single
 * part (`HMOD`) is a reference only when one course alone has it: `RDM`, held
 * by every course of a subject, stays an ordinary word.
 */
interface Referenced {
  readonly reference?: string | null
}

export function findByReference<Found extends Referenced>(
  courses: readonly Found[],
  asked: string,
): Found[] {
  const parts = partsOf(asked)
  if (parts.length === 0) return []
  const found = courses.filter(({ reference }) => reference && holds(partsOf(reference), parts))
  return parts.length === 1 && found.length > 1 ? [] : found
}

function partsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean)
}

function holds(reference: readonly string[], parts: readonly string[]): boolean {
  const last = parts.length - 1
  return reference.some((_, start) =>
    parts.every((part, at) => {
      const held = reference[start + at]
      return at === last && last > 0 ? held?.startsWith(part) : held === part
    }),
  )
}
