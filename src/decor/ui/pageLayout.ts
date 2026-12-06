/**
 * Where the column of the current page sits in the window: the free margins
 * are measured from it. The page shows its column in a <main>, inside the
 * content area (#contenu) that starts after the side bar.
 */
import type { PageLayout } from '../domain/marginDecor.ts'

export const CONTENT_SELECTOR = '#contenu'
const COLUMN_SELECTOR = `${CONTENT_SELECTOR} > main`

export function readPageLayout(): PageLayout | undefined {
  const content = document.querySelector(CONTENT_SELECTOR)
  const column = document.querySelector(COLUMN_SELECTOR)
  if (!content || !column) return undefined
  const columnBox = column.getBoundingClientRect()
  return {
    viewportWidth: document.documentElement.clientWidth,
    contentStart: content.getBoundingClientRect().left,
    column: { left: columnBox.left, right: columnBox.right },
  }
}

/** Size of 1 rem in pixels, which follows the text size chosen by the visitor. */
export function remInPixels(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
}
