import { describe, expect, it, vi } from 'vitest'
import type { RunOutcome } from '../../../app/python/runPython.ts'
import { addCopyButtons } from '../copyableCode.ts'
import { addRunButtons } from '../runnableCode.ts'

function page(): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML =
    '<pre data-runnable="python"><code>print("bonjour")</code></pre>' +
    '<pre><code>print("pas lancé")</code></pre>' +
    '<pre data-runnable="js"><code>console.log(1)</code></pre>'
  addCopyButtons(root)
  return root
}

const flush = () => new Promise((resolve) => setTimeout(resolve))

describe('runnable Python blocks', () => {
  it('adds « Exécuter » to the Python blocks marked to run only, once', () => {
    const root = page()
    const run = () => () => Promise.resolve<RunOutcome>({ kind: 'done', output: '' })
    addRunButtons(root, run, () => false)
    addRunButtons(root, run, () => false)
    const buttons = root.querySelectorAll('.run-code')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]!.textContent).toBe('▶ Exécuter')
    expect(buttons[0]!.getAttribute('aria-label')).toBe('Exécuter le programme Python 1')
    expect(root.querySelector('.code-output')!.hasAttribute('hidden')).toBe(true)
  })

  it('runs the code of the block and shows what it printed under it', async () => {
    const root = page()
    const code = vi.fn<(code: string) => Promise<RunOutcome>>(() =>
      Promise.resolve({ kind: 'done', output: 'bonjour' }),
    )
    addRunButtons(
      root,
      () => code,
      () => true,
    )
    const button = root.querySelector<HTMLButtonElement>('.run-code')!
    button.click()
    expect(button.disabled).toBe(true)
    expect(root.querySelector('.code-output pre')!.textContent).toContain('Chargement de Python')
    await flush()
    expect(code).toHaveBeenCalledWith('print("bonjour")')
    expect(root.querySelector('.code-output pre')!.textContent).toBe('bonjour')
    expect(button.disabled).toBe(false)
  })

  it('shows an error, a stopped program or a missing Python in the colour of errors', async () => {
    const outcomes: RunOutcome[] = [
      { kind: 'error', output: 'avant', error: 'NameError: x' },
      { kind: 'timeout', output: '' },
      { kind: 'unavailable' },
    ]
    const texts = []
    for (const outcome of outcomes) {
      const root = page()
      addRunButtons(
        root,
        () => () => Promise.resolve(outcome),
        () => false,
      )
      root.querySelector<HTMLButtonElement>('.run-code')!.click()
      await flush()
      expect(root.querySelector('.code-output')!.classList).toContain('failed')
      texts.push(root.querySelector('.code-output pre')!.textContent)
    }
    expect(texts).toEqual([
      'avant\nNameError: x',
      'Arrêté : le programme tournait depuis plus de 10 secondes.',
      'Python n’a pas pu être chargé. Vérifie ta connexion puis réessaie.',
    ])
  })
})
