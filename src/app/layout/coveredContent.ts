/**
 * A button of a course must never hide what the reader reads (asked by
 * Timmy on 2026-12-14): no « Copier », « Copier LaTeX », « Agrandir »,
 * « + détail »… may lie over a word, a formula, a drawing or a graph. Each
 * button has a place of its own in the layout; this finds the ones that do not.
 *
 * A button that is itself a word of the text (inline-level, like a word
 * explained in the glossary) is part of what is read, not a button over it.
 *
 * What is read: every piece of text that is not the label of a button, and
 * every picture (image, SVG drawing, canvas, video, frame) that is not the
 * icon of a button. A piece is measured only in the part its scrolling
 * frames let show. A button is named once, with the first thing it covers.
 *
 * The function holds everything it uses: the display check of the site
 * (tools/check-screens.ts) runs it as is inside the browser.
 */

export interface CoveredContent {
  /** Text or label of the button, e.g. `Copier LaTeX`. */
  readonly button: string
  /** Tag and classes of what it covers, e.g. `span.mord`. */
  readonly content: string
  /** The start of the covered text, to find it in the course. */
  readonly text: string
}

export function findCoveredContent(page: Document): CoveredContent[] {
  const AREA = '.course-content'
  const BUTTONS = 'button, [role="button"]'
  const PICTURES = 'img, svg, canvas, video, iframe'
  const HIDDEN = '.visually-hidden'
  const TEXT_LENGTH = 40
  /** Boxes that only touch, or overlap by less than this (px), do not count. */
  const TOLERANCE = 1
  const view = page.defaultView ?? window
  const area = page.querySelector(AREA)
  if (!area) return []

  interface Box {
    readonly left: number
    readonly top: number
    readonly right: number
    readonly bottom: number
  }
  interface Piece {
    readonly box: Box
    readonly element: Element
    readonly text: string
  }

  /** False inside a closed box (a solution, a demonstration), whose text the browser still measures. */
  const rendered = (element: Element): boolean =>
    typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ visibilityProperty: true })
  const visible = (box: Box): boolean => box.right - box.left > 0 && box.bottom - box.top > 0
  const meet = (a: Box, b: Box): boolean =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > TOLERANCE &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > TOLERANCE
  /** The part of a box its scrolling frames, up to the course, let show. */
  const shown = (box: Box, element: Element): Box => {
    let { left, top, right, bottom } = box
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = view.getComputedStyle(parent)
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
        const frame = parent.getBoundingClientRect()
        left = Math.max(left, frame.left)
        top = Math.max(top, frame.top)
        right = Math.min(right, frame.right)
        bottom = Math.min(bottom, frame.bottom)
      }
      if (parent === area) break
    }
    return { left, top, right, bottom }
  }
  const name = (element: Element): string =>
    [element.tagName.toLowerCase(), ...Array.from(element.classList)].join('.')
  const label = (button: Element): string =>
    (button.textContent ?? '').trim() || button.getAttribute('aria-label') || name(button)

  const buttons = Array.from(area.querySelectorAll(BUTTONS))
    .map((element) => ({ element, box: element.getBoundingClientRect() as Box }))
    .filter(({ element, box }) => {
      const style = view.getComputedStyle(element)
      // A word of the text that opens its explanation is text, not a button over it.
      return (
        visible(box) &&
        rendered(element) &&
        style.visibility !== 'hidden' &&
        !style.display.startsWith('inline')
      )
    })
  if (buttons.length === 0) return []

  const pieces: Piece[] = []
  const walker = page.createTreeWalker(area, view.NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? '').trim()
    const parent = node.parentElement
    if (text === '' || !parent || parent.closest(BUTTONS) || parent.closest(HIDDEN)) continue
    if (!rendered(parent)) continue
    const range = page.createRange()
    range.selectNodeContents(node)
    for (const rect of Array.from(range.getClientRects())) {
      const box = shown(rect, parent)
      if (visible(box)) pieces.push({ box, element: parent, text })
    }
  }
  for (const picture of Array.from(area.querySelectorAll(PICTURES))) {
    if (picture.closest(BUTTONS) || picture.parentElement?.closest('svg')) continue
    if (!rendered(picture)) continue
    const box = shown(picture.getBoundingClientRect(), picture)
    if (visible(box)) pieces.push({ box, element: picture, text: '' })
  }

  const found: CoveredContent[] = []
  for (const button of buttons) {
    const covered = pieces.find((piece) => meet(button.box, piece.box))
    if (!covered) continue
    found.push({
      button: label(button.element),
      content: name(covered.element),
      text: covered.text.slice(0, TEXT_LENGTH),
    })
  }
  return found
}
