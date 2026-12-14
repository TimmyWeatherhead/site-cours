/**
 * The row of buttons of a block (domain/toolEdge.ts): a part of the block
 * itself, before or after what it shows, so that it takes its own room in
 * the page and never lies over a word, a formula or a drawing. The buttons
 * are packed against its right end.
 */
import { toolEdge, type ToolEdge } from '../domain/toolEdge.ts'

export const TOOL_BAR_CLASS = 'block-tools'
const EDGE_CLASS: Record<ToolEdge, string> = {
  top: `${TOOL_BAR_CLASS}--top`,
  bottom: `${TOOL_BAR_CLASS}--bottom`,
}
/** Boxes whose top right corner already holds buttons of their own. */
export const HELD_TOP_RIGHT = '.calculation'

/** The edge of a block for its buttons: the bottom inside a box whose top right is held. */
export function edgeOf(block: Element): ToolEdge {
  return toolEdge({ topRightHeld: block.parentElement?.closest(HELD_TOP_RIGHT) != null })
}

/** The row of buttons of `block` at `edge`, made the first time. */
export function toolBar(block: HTMLElement, edge: ToolEdge = edgeOf(block)): HTMLElement {
  const found = Array.from(block.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.classList.contains(EDGE_CLASS[edge]),
  )
  if (found) return found
  const bar = document.createElement('div')
  bar.className = `${TOOL_BAR_CLASS} ${EDGE_CLASS[edge]}`
  if (edge === 'top') block.prepend(bar)
  else block.append(bar)
  return bar
}
