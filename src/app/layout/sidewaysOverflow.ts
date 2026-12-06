/**
 * The page must stay still sideways on a phone (asked by Timmy on
 * 2026-12-06): nothing may stick out of the screen, or the page slides to the
 * left and shows empty space, up to the header. This finds what sticks out.
 *
 * What scrolls inside its own frame (a wide table, a code block, a long
 * formula) does not count, nor what is fixed (the menu drawer waiting off
 * screen). Only the outermost element is named, not each of its pieces.
 *
 * The function holds everything it uses: the width check of the site
 * (tools/check-mobile-width.ts) runs it as is inside the browser.
 */

export interface SidewaysOverflow {
  /** Tag and classes, e.g. `span.katex`. */
  readonly element: string
  readonly left: number
  readonly right: number
  /** The start of its text, to find it in the course. */
  readonly text: string
}

export function findSidewaysOverflow(page: Document, screenWidth: number): SidewaysOverflow[] {
  const TEXT_LENGTH = 60
  const TOLERANCE = 0.5
  const view = page.defaultView ?? window
  const contained = (element: Element): boolean => {
    for (
      let parent = element.parentElement;
      parent && parent !== page.body;
      parent = parent.parentElement
    ) {
      const style = view.getComputedStyle(parent)
      if (style.position === 'fixed' || style.overflowX !== 'visible') return true
    }
    return false
  }
  const sticksOut = (element: Element): boolean => {
    const box = element.getBoundingClientRect()
    if (box.width === 0) return false
    if (box.right <= screenWidth + TOLERANCE && box.left >= -TOLERANCE) return false
    return view.getComputedStyle(element).position !== 'fixed' && !contained(element)
  }
  const found: SidewaysOverflow[] = []
  for (const element of Array.from(page.body.querySelectorAll('*'))) {
    if (!sticksOut(element)) continue
    const parent = element.parentElement
    if (parent && parent !== page.body && sticksOut(parent)) continue
    const box = element.getBoundingClientRect()
    found.push({
      element: [element.tagName.toLowerCase(), ...Array.from(element.classList)].join('.'),
      left: Math.round(box.left),
      right: Math.round(box.right),
      text: (element.textContent ?? '').trim().slice(0, TEXT_LENGTH),
    })
  }
  return found
}
