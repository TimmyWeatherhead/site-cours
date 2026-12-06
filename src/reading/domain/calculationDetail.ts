/**
 * Detail of the calculations (asked by Timmy on 2026-12-06, choice B): the
 * reader picks how many steps of each literal calculation are shown, from
 * the result alone to every step with its rule. It is not the school year
 * (« Lire au niveau »): it is the depth of the calculations.
 *
 * In a course, each step of a `:::: calcul` block carries its level
 * (`- [3] …`); a step is shown when its level is at most the chosen one.
 * The scale is the one of the course checker (`calculation_steps` in
 * tools/format-rules.json of the Cours repository).
 */

export interface DetailLevel {
  /** 1 for the result alone, up to the deepest level. */
  readonly rank: number
  /** Name shown in the list, in French. */
  readonly name: string
}

export const DETAIL_LEVELS: readonly DetailLevel[] = [
  { rank: 1, name: 'Résultat seul' },
  { rank: 2, name: 'Étapes clés' },
  { rank: 3, name: 'Détaillé' },
  { rank: 4, name: 'Toutes les étapes' },
]

const ranks = DETAIL_LEVELS.map((level) => level.rank)
const LOWEST_RANK = Math.min(...ranks)
const HIGHEST_RANK = Math.max(...ranks)

/** Level of a reader who has not chosen yet: the detailed calculations. */
export const DEFAULT_DETAIL_RANK = 3

export function detailLevelName(rank: number): string | undefined {
  return DETAIL_LEVELS.find((level) => level.rank === rank)?.name
}

/** A step without level (not written as `- [n] …`) is always shown. */
export function isStepShown(stepRank: number | undefined, chosenRank: number): boolean {
  return stepRank === undefined || stepRank <= chosenRank
}

export function moreDetail(rank: number): number {
  return Math.min(rank + 1, HIGHEST_RANK)
}

export function lessDetail(rank: number): number {
  return Math.max(rank - 1, LOWEST_RANK)
}

export function isMostDetailed(rank: number): boolean {
  return rank >= HIGHEST_RANK
}

export function isLeastDetailed(rank: number): boolean {
  return rank <= LOWEST_RANK
}

/** A level read from a page or from the browser; undefined when it is not on the scale. */
export function parseDetailRank(value: string | null | undefined): number | undefined {
  if (value === null || value === undefined || !/^\d+$/.test(value)) return undefined
  const rank = Number(value)
  return ranks.includes(rank) ? rank : undefined
}
