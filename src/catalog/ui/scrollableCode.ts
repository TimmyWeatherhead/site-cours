/**
 * A code block or a table wider than its box scrolls sideways; to let a
 * keyboard reader scroll it too, it joins the tab order as a named region.
 * One that fits stays out of the tab order, so it adds no useless stop. Each
 * region is named by its place among its kind, so that no two share a name.
 */
const CODE_BLOCK_NAME = 'Bloc de code'
const TABLE_NAME = 'Tableau'

function letKeyboardScroll(boxes: Iterable<[number, HTMLElement]>, name: string): void {
  for (const [index, box] of boxes) {
    if (box.scrollWidth > box.clientWidth) {
      box.setAttribute('tabindex', '0')
      box.setAttribute('role', 'region')
      box.setAttribute('aria-label', `${name} ${index + 1}`)
    } else {
      box.removeAttribute('tabindex')
      box.removeAttribute('role')
      box.removeAttribute('aria-label')
    }
  }
}

export function letKeyboardScrollCode(root: ParentNode): void {
  letKeyboardScroll(root.querySelectorAll<HTMLElement>('pre').entries(), CODE_BLOCK_NAME)
}

/** Tables sit in the `.table-scroll` frame written by the Markdown renderer. */
export function letKeyboardScrollTables(root: ParentNode): void {
  letKeyboardScroll(root.querySelectorAll<HTMLElement>('.table-scroll').entries(), TABLE_NAME)
}
