import { describe, expect, it, vi } from 'vitest'
import { addEasyReadButtons } from '../easyReadButtons.ts'

function page() {
  const root = document.createElement('article')
  root.innerHTML =
    '<details class="easy-read"><summary>Facile à lire</summary><p>Un texte simple.</p></details>' +
    '<details class="demonstration"><summary>Démonstration</summary></details>'
  return root
}

describe('addEasyReadButtons', () => {
  it('puts a play button in the title of each box « Facile à lire », and only there', () => {
    const root = page()
    addEasyReadButtons(root, () => {})
    addEasyReadButtons(root, () => {})
    const buttons = root.querySelectorAll('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]?.closest('summary')?.textContent).toContain('Facile à lire')
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Écouter ce texte facile à lire')
  })

  it('opens the box and reads it, without the press closing it again', () => {
    const root = page()
    const play = vi.fn<(box: HTMLElement) => void>()
    addEasyReadButtons(root, play)
    const box = root.querySelector('details') as HTMLDetailsElement
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    root.querySelector('button')?.dispatchEvent(click)
    expect(box.open).toBe(true)
    expect(click.defaultPrevented).toBe(true)
    expect(play).toHaveBeenCalledWith(box)
  })
})
