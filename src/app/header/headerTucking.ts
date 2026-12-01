/**
 * On small screens the header slides away while the reader scrolls down and
 * comes back as soon as they scroll up; on wide screens it always stays.
 */
export interface ScrollMove {
  /** True when the screen is wide enough for the side bar (the header then stays). */
  readonly wide: boolean
  readonly headerHeight: number
  readonly tucked: boolean
  readonly previousY: number
  readonly y: number
}

/** Moves smaller than this (in pixels) keep the header as it is. */
const TREMBLE = 6

export function shouldTuckHeader(move: ScrollMove): boolean {
  if (move.wide || move.y <= move.headerHeight) return false
  const delta = move.y - move.previousY
  if (Math.abs(delta) < TREMBLE) return move.tucked
  return delta > 0
}
