/**
 * Maths formulas of a course (point 1), once in the page:
 *
 * - KaTeX sizes its boxes with style attributes, which the security policy
 *   of the site blocks; the build moved them to `data-style`, applied here
 *   through the CSSOM, which the policy allows.
 * - Each formula block gets a « Copier LaTeX » button in its top right
 *   corner, which puts its LaTeX source in the clipboard.
 *
 * Calling it again on the same page adds nothing.
 */
import { COPIED_MS, type CopyText } from './copyableCode.ts'

const COPY = 'Copier LaTeX'
const COPIED = 'Copié'
const FAILED = 'Échec de la copie'

export function applyMathStyles(root: ParentNode): void {
  for (const element of root.querySelectorAll<HTMLElement>('[data-style]')) {
    element.style.cssText = element.dataset.style ?? ''
    element.removeAttribute('data-style')
  }
}

export function addLatexCopyButtons(
  root: ParentNode,
  copy: CopyText = (text) => navigator.clipboard.writeText(text),
): void {
  for (const [index, block] of root.querySelectorAll<HTMLElement>('.math-block').entries()) {
    if (block.querySelector('.copy-code')) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'copy-code'
    button.textContent = COPY
    button.setAttribute('aria-label', `Copier le LaTeX de la formule ${index + 1}`)
    let reset: ReturnType<typeof setTimeout> | undefined
    button.addEventListener('click', () => {
      copy(block.dataset.tex ?? '').then(
        () => (button.textContent = COPIED),
        () => (button.textContent = FAILED),
      )
      clearTimeout(reset)
      reset = setTimeout(() => (button.textContent = COPY), COPIED_MS)
    })
    block.append(button)
  }
}
