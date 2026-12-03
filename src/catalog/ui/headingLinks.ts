/**
 * Each section title (h2, h3) of a course gets a small chain-link button
 * after its text (8B), which puts the address of that section in the
 * clipboard, then shows « ✓ Lien copié » for a moment. Calling it again on the
 * same page adds nothing.
 */
import { COPIED_MS, type CopyText } from './copyableCode.ts'

const LABEL = 'Copier le lien de cette section'
const COPIED = '✓ Lien copié'
const FAILED = 'Échec de la copie'
const SVG = 'http://www.w3.org/2000/svg'

/** Two links of a chain, drawn with the stroke of the text. */
function chainIcon(): SVGSVGElement {
  const icon = document.createElementNS(SVG, 'svg')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.setAttribute('aria-hidden', 'true')
  for (const d of [
    'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1',
    'M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  ]) {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', d)
    icon.append(path)
  }
  return icon
}

/** Address of a section: the page being read, with the anchor of the section. */
export function sectionAddress(anchor: string, page: string = window.location.href): string {
  const address = new URL(page)
  address.hash = anchor
  return address.href
}

export function addHeadingLinks(
  root: ParentNode,
  copy: CopyText = (text) => navigator.clipboard.writeText(text),
  page?: () => string,
): void {
  for (const heading of root.querySelectorAll<HTMLElement>('h2[id], h3[id]')) {
    if (heading.querySelector('.heading-link')) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'heading-link'
    button.title = LABEL
    button.setAttribute('aria-label', LABEL)
    button.append(chainIcon())
    // Read out when it changes: the result of the copy.
    const status = document.createElement('span')
    status.className = 'heading-link-status'
    status.setAttribute('role', 'status')
    button.append(status)

    let reset: ReturnType<typeof setTimeout> | undefined
    button.addEventListener('click', () => {
      const address = sectionAddress(heading.id, page?.())
      copy(address).then(
        () => {
          button.classList.add('copied')
          status.textContent = COPIED
        },
        () => (status.textContent = FAILED),
      )
      clearTimeout(reset)
      reset = setTimeout(() => {
        button.classList.remove('copied')
        status.textContent = ''
      }, COPIED_MS)
    })
    heading.append(button)
  }
}
