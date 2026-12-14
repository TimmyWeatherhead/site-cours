import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COPIED_MS } from '../copyableCode.ts'
import {
  addLatexCopyButtons,
  applyMathStyles,
  fitWideFormulas,
  refitWhenFontsLoad,
  WIDE_FORMULA_CLASS,
} from '../mathBlocks.ts'

function article(): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML =
    '<p>Si <span class="katex"><span class="strut" data-style="height:0.68em;"></span></span></p>' +
    '<div class="math-block" data-tex="x = \\frac{1}{2}"><span class="katex-display"></span></div>' +
    '<div class="math-block" data-tex="E = mc^2"></div>'
  return root
}

describe('applyMathStyles', () => {
  it('gives each box the size the build wrote in data-style', () => {
    const root = article()
    applyMathStyles(root)
    const strut = root.querySelector<HTMLElement>('.strut')!
    expect(strut.style.height).toBe('0.68em')
    expect(strut.hasAttribute('data-style')).toBe(false)
  })
})

describe('addLatexCopyButtons', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('adds one « Copier LaTeX » button per formula block, only once', () => {
    const root = article()
    addLatexCopyButtons(root, () => Promise.resolve())
    addLatexCopyButtons(root, () => Promise.resolve())
    const buttons = [...root.querySelectorAll('.math-block button.copy-code')]
    expect(buttons.map((button) => button.textContent)).toEqual(['Copier LaTeX', 'Copier LaTeX'])
    expect(buttons[1]?.getAttribute('aria-label')).toBe('Copier le LaTeX de la formule 2')
  })

  it('puts the button in a row above a formula on its own, apart from the formula', () => {
    const root = article()
    addLatexCopyButtons(root, () => Promise.resolve())
    const block = root.querySelector('.math-block')!
    expect(block.firstElementChild?.matches('.block-tools--top')).toBe(true)
    expect(block.firstElementChild?.querySelector('.copy-code')).not.toBeNull()
  })

  it('puts it in a row at the bottom right inside a calculation, whose top right holds « − détail » / « + détail »', () => {
    const root = document.createElement('article')
    root.innerHTML =
      '<div class="calculation"><div class="calculation-tools"><button>− détail</button></div>' +
      '<ul><li><div class="math-block" data-tex="R_e"><span class="katex-display"></span></div></li></ul></div>'
    addLatexCopyButtons(root, () => Promise.resolve())
    const block = root.querySelector('.math-block')!
    expect(block.lastElementChild?.matches('.block-tools--bottom')).toBe(true)
    expect(block.lastElementChild?.textContent).toBe('Copier LaTeX')
  })

  it('copies the LaTeX source of its block, says so, then reads « Copier LaTeX » again', async () => {
    const copied: string[] = []
    const root = article()
    addLatexCopyButtons(root, (text) => {
      copied.push(text)
      return Promise.resolve()
    })
    const button = root.querySelector<HTMLButtonElement>('.math-block button')!
    button.click()
    await vi.waitFor(() => expect(button.textContent).toBe('Copié'))
    expect(copied).toEqual(['x = \\frac{1}{2}'])
    vi.advanceTimersByTime(COPIED_MS)
    expect(button.textContent).toBe('Copier LaTeX')
  })
})

describe('fitWideFormulas', () => {
  /** A formula in the text, `width` pixels wide, in a paragraph `room` pixels wide. */
  function inlineFormula(width: number, room: number) {
    const root = document.createElement('article')
    const paragraph = document.createElement('p')
    Object.defineProperty(paragraph, 'clientWidth', { value: room, configurable: true })
    const formula = document.createElement('span')
    formula.className = 'katex'
    formula.getBoundingClientRect = () => ({ width }) as DOMRect
    paragraph.append('Texte ', formula)
    root.append(paragraph)
    return { root, formula }
  }

  it('lets a formula of the text wider than its line scroll in its own frame, so the page stays still', () => {
    const { root, formula } = inlineFormula(420, 328)
    fitWideFormulas(root)
    expect(formula.classList.contains(WIDE_FORMULA_CLASS)).toBe(true)
    expect(formula.getAttribute('tabindex')).toBe('0')
    expect(formula.getAttribute('role')).toBe('region')
    expect(formula.getAttribute('aria-label')).toBe('Formule 1')
  })

  it('leaves in the line a formula that fits, even one that was too wide before', () => {
    const { root, formula } = inlineFormula(120, 328)
    formula.classList.add(WIDE_FORMULA_CLASS)
    formula.setAttribute('tabindex', '0')
    fitWideFormulas(root)
    expect(formula.classList.contains(WIDE_FORMULA_CLASS)).toBe(false)
    expect(formula.hasAttribute('tabindex')).toBe(false)
    expect(formula.hasAttribute('role')).toBe(false)
  })

  it('leaves the formula blocks alone: their frame scrolls already', () => {
    const root = document.createElement('article')
    root.innerHTML =
      '<div class="math-block"><span class="katex-display"><span class="katex"></span></span></div>'
    const formula = root.querySelector<HTMLElement>('.katex')!
    formula.getBoundingClientRect = () => ({ width: 900 }) as DOMRect
    fitWideFormulas(root)
    expect(formula.classList.contains(WIDE_FORMULA_CLASS)).toBe(false)
  })
})

describe('refitWhenFontsLoad', () => {
  it('measures the formulas again once the maths fonts have arrived, which widens them', () => {
    const fonts = new EventTarget()
    const refit = vi.fn<() => void>()
    const stop = refitWhenFontsLoad(refit, fonts)
    fonts.dispatchEvent(new Event('loadingdone'))
    expect(refit).toHaveBeenCalledTimes(1)
    stop()
    fonts.dispatchEvent(new Event('loadingdone'))
    expect(refit).toHaveBeenCalledTimes(1)
  })

  it('does nothing in a browser without font events', () => {
    expect(() => refitWhenFontsLoad(vi.fn<() => void>(), undefined)()).not.toThrow()
  })
})
