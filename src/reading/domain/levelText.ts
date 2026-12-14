/**
 * Text adapted to the reading level (asked by Timmy on 2026-12-06, made
 * automatic on 2026-12-06 21:58): a passage of a course may be written
 * several times, once per school year, and the page shows the one that
 * fits the year chosen in « Lire au niveau », as soon as it is chosen.
 *
 * Each variant names the first year it is written for. The reader gets the
 * latest variant written for their year or an earlier one; a reader younger
 * than every variant gets the easiest one. A variant whose year is unknown
 * is shown only when no year of the passage is known.
 *
 * Since 2026-12-13 (choice A of Timmy), a hidden marker names each zone for
 * the writers of the courses, on its own line just before the variants:
 * « <!-- zone-niveau <name> : <first year> → <last year> --> ». The reader
 * never sees it.
 */

export const ZONE_MARKER_OPENING = '<!-- zone-niveau '
const ZONE_MARKER_CLOSING = '-->'

/** True for a line that is only the hidden marker of a zone. */
export function isZoneMarker(line: string): boolean {
  const text = line.trim()
  return text.startsWith(ZONE_MARKER_OPENING) && text.endsWith(ZONE_MARKER_CLOSING)
}

/** Index of the variant to show, given the rank of each variant's year and the reader's. */
export function chooseLevelVariant(
  variantRanks: readonly (number | undefined)[],
  readerRank: number | undefined,
): number {
  const known = variantRanks.flatMap((rank, index) => (rank === undefined ? [] : [{ rank, index }]))
  if (known.length === 0 || readerRank === undefined) return 0
  const fitting = known.filter((variant) => variant.rank <= readerRank)
  const pool = fitting.length > 0 ? fitting : known
  const pick = fitting.length > 0 ? Math.max : Math.min
  const target = pick(...pool.map((variant) => variant.rank))
  return pool.find((variant) => variant.rank === target)?.index ?? 0
}
