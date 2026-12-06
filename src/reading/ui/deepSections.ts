/**
 * Deep sections folded (reading levels, proposal C): a section whose title
 * starts with « Approfondissement » is folded for a reader in a year before
 * the year of the course. Its title stays, followed by a button that opens it;
 * printing shows everything (see the styles). Calling it again first unfolds.
 */
import { DEEP_SECTION_PREFIX } from '../domain/readingRules.ts'

const FOLDED = 'deep-folded'
const TOGGLE = 'deep-toggle'
const HEADING = /^H([1-6])$/
const HEADING_NUMBER = 'heading-number'
const OPEN_LABEL = 'Approfondissement replié pour ta classe : afficher'

export function foldDeepSections(root: HTMLElement, fold: boolean): void {
  for (const toggle of Array.from(root.querySelectorAll(`.${TOGGLE}`))) toggle.remove()
  for (const element of Array.from(root.querySelectorAll(`.${FOLDED}`))) {
    element.classList.remove(FOLDED)
  }
  if (!fold) return

  for (const heading of Array.from(root.querySelectorAll<HTMLElement>('h2, h3'))) {
    if (!titleOf(heading).startsWith(DEEP_SECTION_PREFIX)) continue
    const level = headingLevel(heading)
    const content: Element[] = []
    for (
      let next = heading.nextElementSibling;
      next !== null && !(headingLevel(next) > 0 && headingLevel(next) <= level);
      next = next.nextElementSibling
    ) {
      if (!next.classList.contains(TOGGLE)) content.push(next)
    }
    if (content.length === 0) continue
    for (const element of content) element.classList.add(FOLDED)
    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.className = TOGGLE
    toggle.setAttribute('aria-expanded', 'false')
    toggle.textContent = `▸ ${OPEN_LABEL}`
    toggle.addEventListener('click', () => {
      for (const element of content) element.classList.remove(FOLDED)
      toggle.remove()
    })
    heading.after(toggle)
  }
}

/** The words of a title, without the number the renderer puts before them. */
function titleOf(heading: HTMLElement): string {
  return Array.from(heading.childNodes)
    .filter((node) => !(node instanceof Element && node.classList.contains(HEADING_NUMBER)))
    .map((node) => node.textContent ?? '')
    .join('')
    .trim()
}

function headingLevel(element: Element): number {
  return Number(HEADING.exec(element.tagName)?.[1] ?? 0)
}
