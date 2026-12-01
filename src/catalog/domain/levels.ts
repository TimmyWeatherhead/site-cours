/**
 * Level scale of the courses and level of one course.
 *
 * The scale is declared in the root `index.md` of the content directory
 * (`niveaux: [Débutant, Intermédiaire, Avancé, Expert]`); the code knows no
 * level name. A course writes one level (`avance`) or a range
 * (`debutant-avance`), compared with the scale after slugify, so accents and
 * capitals do not matter.
 *
 * Reading is tolerant: an unknown level is never an error, it is added at the
 * end of the scale with a warning. Because a dash separates the two ends of a
 * range, a level name must be a single word (no dash, no space).
 */
import type { FrontMatterValue } from './frontMatter.ts'
import { slugify } from './slug.ts'

export interface Level {
  /** Slug of the name, e.g. `avance`. */
  readonly id: string
  /** Name as declared, e.g. `Avancé`. */
  readonly name: string
  /** Position in the scale, 0 for the easiest level. */
  readonly rank: number
}

export interface LevelScale {
  readonly levels: readonly Level[]
}

export interface LevelRange {
  readonly from: Level
  readonly to: Level
}

export type LevelWarningCode =
  | 'invalid-levels'
  | 'level-name-not-one-word'
  | 'duplicate-level'
  | 'invalid-level'
  | 'unknown-level'
  | 'reversed-level-range'

export interface LevelWarning {
  readonly code: LevelWarningCode
  /** The offending name or value, to help the author find it. */
  readonly detail: string
}

const RANGE_SEPARATOR = '-'

/** Builds the scale from the `niveaux` field of the root `index.md`. */
export function createLevelScale(declared: FrontMatterValue | undefined): {
  scale: LevelScale
  warnings: LevelWarning[]
} {
  const warnings: LevelWarning[] = []
  if (declared === undefined) return { scale: { levels: [] }, warnings }
  if (typeof declared === 'number') {
    return {
      scale: { levels: [] },
      warnings: [{ code: 'invalid-levels', detail: String(declared) }],
    }
  }

  const levels: Level[] = []
  for (const name of typeof declared === 'string' ? [declared] : declared) {
    const id = slugify(name)
    if (id === '' || id.includes(RANGE_SEPARATOR)) {
      warnings.push({ code: 'level-name-not-one-word', detail: name })
    } else if (levels.some((level) => level.id === id)) {
      warnings.push({ code: 'duplicate-level', detail: name })
    } else {
      levels.push({ id, name, rank: levels.length })
    }
  }
  return { scale: { levels }, warnings }
}

/**
 * Reads the `niveau` field of a course. Returns the range (one level gives a
 * range from that level to itself), and the scale, extended when the course
 * uses an unknown level. The given scale is never modified.
 */
export function resolveLevel(
  value: FrontMatterValue | undefined,
  scale: LevelScale,
): { range: LevelRange | undefined; scale: LevelScale; warnings: LevelWarning[] } {
  if (value === undefined) return { range: undefined, scale, warnings: [] }
  const invalid = {
    range: undefined,
    scale,
    warnings: [{ code: 'invalid-level' as const, detail: String(value) }],
  }
  if (typeof value !== 'string') return invalid

  const ids = value.split(RANGE_SEPARATOR).map((part) => slugify(part))
  if (ids.length > 2 || ids.some((id) => id === '')) return invalid

  const warnings: LevelWarning[] = []
  const levels = [...scale.levels]
  const [from, to] = ids.map((id) => {
    const known = levels.find((level) => level.id === id)
    if (known) return known
    const added = { id, name: id, rank: levels.length }
    levels.push(added)
    warnings.push({ code: 'unknown-level', detail: id })
    return added
  })
  if (from === undefined) return invalid
  const end = to ?? from

  const extended = levels.length === scale.levels.length ? scale : { levels }
  if (end.rank < from.rank) {
    warnings.push({ code: 'reversed-level-range', detail: value })
    return { range: { from: end, to: from }, scale: extended, warnings }
  }
  return { range: { from, to: end }, scale: extended, warnings }
}
