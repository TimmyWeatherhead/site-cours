/**
 * Maths formulas of a course (point 1), once in the page:
 *
 * - KaTeX sizes its boxes with style attributes, which the security policy
 *   of the site blocks; the build moved them to `data-style`, applied here
 *   through the CSSOM, which the policy allows.
 * - Each formula block gets a « Copier LaTeX » button, which puts its LaTeX
 *   source in the clipboard. It stands in the row of buttons of the block
 *   (blockTools): at its top right, or at its bottom right inside a
 *   calculation, whose top right holds « − détail » / « + détail ».
 *
 * Calling it again on the same page adds nothing.
 */
import { toolBar } from '../../blockTools/ui/toolBar.ts'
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
    toolBar(block).append(button)
  }
}

/** Class of a formula of the text too wide for its line: it scrolls in its own frame. */
export const WIDE_FORMULA_CLASS = 'math-wide'
const WIDE_FORMULA_NAME = 'Formule'
/** The block a formula of the text sits in, whose width it must fit. */
const LINE_SELECTOR = 'p, li, td, th, dd, blockquote, figcaption, div'

/**
 * A formula of the text cannot break like words when it is one group (a
 * whole `\boldsymbol{…}` for instance): on a phone it would stick out and
 * let the page slide sideways. A formula wider than its line becomes a frame
 * of its own that scrolls sideways, reachable at the keyboard like a wide
 * code block; one that fits stays in the line. Called again when the article
 * changes width.
 */
/** Width of the text inside a block, without its padding. */
function contentWidth(block: HTMLElement): number {
  const style = getComputedStyle(block)
  return (
    block.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  )
}

export function fitWideFormulas(root: ParentNode): void {
  const formulas = Array.from(root.querySelectorAll<HTMLElement>('.katex')).filter(
    (formula) => formula.closest('.katex-display') === null,
  )
  let wide = 0
  for (const formula of formulas) {
    formula.classList.remove(WIDE_FORMULA_CLASS)
    const line = formula.parentElement?.closest<HTMLElement>(LINE_SELECTOR)
    const room = line ? contentWidth(line) : 0
    if (room > 0 && formula.getBoundingClientRect().width > room) {
      wide += 1
      formula.classList.add(WIDE_FORMULA_CLASS)
      formula.setAttribute('tabindex', '0')
      formula.setAttribute('role', 'region')
      formula.setAttribute('aria-label', `${WIDE_FORMULA_NAME} ${wide}`)
    } else {
      formula.removeAttribute('tabindex')
      formula.removeAttribute('role')
      formula.removeAttribute('aria-label')
    }
  }
}

const FONTS_LOADED = 'loadingdone'

/**
 * KaTeX draws with its own fonts; until they arrive, a formula is measured in
 * a narrower fallback font and looks like it fits. Measures again each time
 * fonts finish loading; returns the function that stops listening.
 */
export function refitWhenFontsLoad(
  refit: () => void,
  fonts: EventTarget | undefined = typeof document === 'undefined' ? undefined : document.fonts,
): () => void {
  if (fonts === undefined) return () => {}
  fonts.addEventListener(FONTS_LOADED, refit)
  return () => fonts.removeEventListener(FONTS_LOADED, refit)
}
