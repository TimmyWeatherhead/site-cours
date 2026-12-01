/**
 * A code block wider than its box scrolls sideways; to let a keyboard reader
 * scroll it too, it joins the tab order as a named region. A block that fits
 * stays out of the tab order, so it adds no useless stop. Each region is
 * named by its place among the code blocks, so that no two share a name.
 */
const CODE_BLOCK_NAME = 'Bloc de code'

export function letKeyboardScrollCode(root: ParentNode): void {
  for (const [index, block] of root.querySelectorAll<HTMLElement>('pre').entries()) {
    if (block.scrollWidth > block.clientWidth) {
      block.setAttribute('tabindex', '0')
      block.setAttribute('role', 'region')
      block.setAttribute('aria-label', `${CODE_BLOCK_NAME} ${index + 1}`)
    } else {
      block.removeAttribute('tabindex')
      block.removeAttribute('role')
      block.removeAttribute('aria-label')
    }
  }
}
