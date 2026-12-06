import { describe, expect, it } from 'vitest'
import { foldDeepSections } from '../deepSections.ts'

function article(): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML =
    '<h2 id="base">Base</h2><p>a</p>' +
    '<h2 id="plus">Approfondissement : fonctions hyperboliques</h2><p>b</p><h3>Détail</h3><p>c</p>' +
    '<h2 id="fin">Fin</h2><p>d</p>'
  return root
}
const folded = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('.deep-folded')).map((element) => element.textContent)

describe('foldDeepSections', () => {
  it('folds the text of a deep section, up to the next title of its level, keeping its title', () => {
    const root = article()
    foldDeepSections(root, true)
    expect(folded(root)).toEqual(['b', 'Détail', 'c'])
    const toggle = root.querySelector<HTMLButtonElement>('.deep-toggle')
    expect(toggle?.previousElementSibling?.id).toBe('plus')
    expect(toggle?.getAttribute('aria-expanded')).toBe('false')
  })

  it('recognises a numbered title, as the courses render them', () => {
    const root = document.createElement('article')
    root.innerHTML =
      '<h2>Les formules</h2><h3 id="plus"><span class="heading-number">2.1</span> Approfondissement : limite</h3><p>b</p>'
    foldDeepSections(root, true)
    expect(folded(root)).toEqual(['b'])
  })

  it('opens a folded section when the reader asks, and only that one', () => {
    const root = article()
    foldDeepSections(root, true)
    root.querySelector<HTMLButtonElement>('.deep-toggle')?.click()
    expect(folded(root)).toEqual([])
    expect(root.querySelector('.deep-toggle')).toBeNull()
  })

  it('shows everything when the reader is at the year of the course, and folds once only', () => {
    const root = article()
    foldDeepSections(root, true)
    foldDeepSections(root, true)
    expect(root.querySelectorAll('.deep-toggle')).toHaveLength(1)
    foldDeepSections(root, false)
    expect(folded(root)).toEqual([])
    expect(root.querySelector('.deep-toggle')).toBeNull()
  })
})
