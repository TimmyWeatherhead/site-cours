import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addCopyButtons, COPIED_MS } from '../copyableCode.ts'

function article(...codes: string[]): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML = codes.map((code) => `<pre><code>${code}</code></pre>`).join('<p>texte</p>')
  return root
}

describe('addCopyButtons', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('adds a « Copier » button in the frame of each code block, named after its place', () => {
    const root = article('a = 1', 'b = 2')
    addCopyButtons(root, () => Promise.resolve())
    const blocks = root.querySelectorAll('.code-block')
    expect(blocks).toHaveLength(2)
    const buttons = [...root.querySelectorAll('button.copy-code')]
    expect(buttons.map((button) => button.textContent)).toEqual(['Copier', 'Copier'])
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Copier le bloc de code 1',
      'Copier le bloc de code 2',
    ])
    expect(buttons[0]?.getAttribute('type')).toBe('button')
    expect(blocks[0]?.querySelector('pre')?.textContent, `the button is not in the code`).toBe(
      'a = 1',
    )
  })

  it('adds the buttons only once, however often it is called', () => {
    const root = article('a = 1')
    addCopyButtons(root, () => Promise.resolve())
    addCopyButtons(root, () => Promise.resolve())
    expect(root.querySelectorAll('button.copy-code')).toHaveLength(1)
    expect(root.querySelectorAll('.code-block')).toHaveLength(1)
  })

  it('copies the text of its block, says so, then shows « Copier » again', async () => {
    const copied: string[] = []
    const root = article('line 1\nline 2', 'other')
    addCopyButtons(root, (text) => {
      copied.push(text)
      return Promise.resolve()
    })
    const button = root.querySelector<HTMLButtonElement>('button.copy-code')!
    button.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(copied).toEqual(['line 1\nline 2'])
    expect(button.textContent).toBe('Copié')
    await vi.advanceTimersByTimeAsync(COPIED_MS)
    expect(button.textContent).toBe('Copier')
  })

  it('says when the copy failed', async () => {
    const root = article('a = 1')
    addCopyButtons(root, () => Promise.reject(new Error('refusé')))
    const button = root.querySelector<HTMLButtonElement>('button.copy-code')!
    button.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(button.textContent).toBe('Échec de la copie')
  })
})
