import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COPIED_MS } from '../copyableCode.ts'
import { addLatexCopyButtons, applyMathStyles } from '../mathBlocks.ts'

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
