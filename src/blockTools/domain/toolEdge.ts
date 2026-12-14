/**
 * Where the buttons of a block of a course stand (asked by Timmy on
 * 2026-12-14). A block (a code block, a formula, a diagram…) keeps its
 * buttons in a row of their own, at its right end, so they never lie over
 * what is read. The row is at the top of the block, unless the top right
 * corner is already held by the buttons of the box around it (the
 * « − détail » / « + détail » of a calculation): then it goes to the bottom
 * right. Every row of a box ends on the same right edge.
 */

/** The top or the bottom of a block, where its row of buttons stands. */
export type ToolEdge = 'top' | 'bottom'

export interface ToolPlace {
  /** True when the box around the block already has buttons in its top right corner. */
  readonly topRightHeld: boolean
}

export function toolEdge(place: ToolPlace): ToolEdge {
  return place.topRightHeld ? 'bottom' : 'top'
}
