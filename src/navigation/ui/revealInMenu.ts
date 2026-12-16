/**
 * Brings the course being read into view inside the menu, without moving
 * the page: only when the menu scrolls on its own (the drawer of small
 * screens). On wide screens the menu scrolls with the page, which must stay
 * where the visitor left it.
 */
const SCROLLING_OVERFLOWS: ReadonlySet<string> = new Set(['auto', 'scroll'])

export function revealInMenu(element: Element | null | undefined): void {
  const box = element?.closest('aside')
  if (!element || !(box instanceof HTMLElement)) return
  if (!SCROLLING_OVERFLOWS.has(getComputedStyle(box).overflowY)) return
  const boxRect = box.getBoundingClientRect()
  const rect = element.getBoundingClientRect()
  if (rect.top < boxRect.top) box.scrollTop -= boxRect.top - rect.top
  else if (rect.bottom > boxRect.bottom) box.scrollTop += rect.bottom - boxRect.bottom
}
