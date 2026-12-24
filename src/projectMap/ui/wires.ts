/** The lines drawn between two documents of the map: square, with round corners, as on a plan. */

export interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

const CORNER = 7
/** Room for the point of the arrow, before the document. */
const ARROW = 5
/** Where the line goes down, before the document. */
const GUTTER = 15
/** Lines that arrive side by side are set apart. */
const LANE_WIDTH = 4
const LANES = 3
/** Two documents this close, one above the other, are joined by a straight line. */
const STACKED = 14

export function wirePath(from: Box, to: Box, rank = 0): string {
  const startY = (from.top + from.bottom) / 2
  const endY = (to.top + to.bottom) / 2
  const end = to.left - ARROW
  const turn = to.left - GUTTER + (rank % LANES) * LANE_WIDTH
  if (to.left > from.right) return squarePath(from.right, startY, turn, end, endY)
  if (Math.abs(to.top - from.bottom) < STACKED) {
    return `M${(from.left + from.right) / 2},${from.bottom}V${to.top - ARROW}`
  }
  return squarePath(from.left, startY, turn, end, endY)
}

function squarePath(x1: number, y1: number, turn: number, x2: number, y2: number): string {
  const down = Math.sign(y2 - y1)
  const across = Math.sign(turn - x1)
  const corner = Math.min(CORNER, Math.abs(y2 - y1) / 2, Math.abs(turn - x1), Math.abs(x2 - turn))
  return [
    `M${x1},${y1}H${turn - across * corner}`,
    `Q${turn},${y1} ${turn},${y1 + down * corner}`,
    `V${y2 - down * corner}`,
    `Q${turn},${y2} ${turn + corner},${y2}`,
    `H${x2}`,
  ].join('')
}
