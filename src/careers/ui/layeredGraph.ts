/**
 * Places the courses of a career on the layered graph (page « Métiers »): one
 * band per school year, the easiest at the bottom, the courses without year in
 * the top band, under the job. A crowded year wraps on several rows; the
 * courses of a row share its width evenly.
 */

export interface GraphSize {
  readonly width: number
  /** Most courses side by side on one row. */
  readonly maxPerRow: number
  readonly rowHeight: number
  /** Room above the first row, for the job. */
  readonly top: number
  readonly bottom: number
  /** Room on the left, for the names of the school years. */
  readonly left?: number
}

export interface PlacedNode {
  readonly id: string
  /** Centre of the course. */
  readonly x: number
  readonly y: number
  /** Width of its slot on the row. */
  readonly width: number
}

export interface LayeredGraph {
  readonly height: number
  /** First row of each school year, top first; rank null for the courses without year. */
  readonly rows: readonly { readonly rank: number | null; readonly y: number }[]
  readonly nodes: readonly PlacedNode[]
}

export function layeredGraph(
  steps: readonly { readonly id: string; readonly gradeRank: number | null }[],
  size: GraphSize,
): LayeredGraph {
  const ranks = [...new Set(steps.map((step) => step.gradeRank))].sort((a, b) =>
    a === null ? -1 : b === null ? 1 : b - a,
  )
  const lines = ranks.flatMap((rank) => {
    const members = steps.filter((step) => step.gradeRank === rank)
    const chunks: { rank: number | null; ids: string[] }[] = []
    for (let start = 0; start < members.length; start += size.maxPerRow) {
      chunks.push({
        rank,
        ids: members.slice(start, start + size.maxPerRow).map((step) => step.id),
      })
    }
    // Inside a year, the first courses (the deeper prerequisites) go lowest.
    return chunks.reverse()
  })
  const yOf = (line: number) => size.top + line * size.rowHeight + size.rowHeight / 2
  const placed = new Map<string, PlacedNode>()
  const rows: { rank: number | null; y: number }[] = []
  lines.forEach((line, index) => {
    const y = yOf(index)
    const left = size.left ?? 0
    const slot = (size.width - left) / (line.ids.length + 1)
    if (rows.every((row) => row.rank !== line.rank)) rows.push({ rank: line.rank, y })
    line.ids.forEach((id, position) =>
      placed.set(id, { id, x: left + (position + 1) * slot, y, width: slot - size.width / 50 }),
    )
  })
  return {
    height: size.top + lines.length * size.rowHeight + size.bottom,
    rows,
    nodes: steps.flatMap((step) => placed.get(step.id) ?? []),
  }
}
