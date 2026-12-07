import { describe, expect, it } from 'vitest'
import { showLevelText } from '../levelText.ts'

const RANKS: Record<string, number> = { '3ème': 0, Seconde: 1, Terminale: 3, 'BAC+1': 4 }
const rankOf = (name: string) => RANKS[name]

const variant = (grade: string, text: string) =>
  `<div class="level-text" data-grade="${grade}"><p>${text}</p></div>`

function article(html: string): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML = html
  return root
}

const shown = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('.level-text'))
    .filter((element) => !element.hidden)
    .map((element) => element.textContent)

describe('showLevelText', () => {
  it('shows one variant of each passage, the one of the reader year', () => {
    const root = article(
      variant('3ème', 'simple') +
        variant('Terminale', 'précis') +
        '<p>suite</p>' +
        variant('Seconde', 'autre simple') +
        variant('BAC+1', 'autre précis'),
    )
    showLevelText(root, rankOf, 3)
    expect(shown(root)).toEqual(['précis', 'autre simple'])
  })

  it('changes the text as soon as the reader picks another year', () => {
    const root = article(variant('3ème', 'simple') + variant('Terminale', 'précis'))
    showLevelText(root, rankOf, 4)
    expect(shown(root)).toEqual(['précis'])
    showLevelText(root, rankOf, 0)
    expect(shown(root)).toEqual(['simple'])
  })

  it('marks the passages that have several variants', () => {
    const root = article(
      variant('3ème', 'simple') +
        variant('Terminale', 'précis') +
        '<p>suite</p>' +
        variant('Seconde', 'seul'),
    )
    showLevelText(root, rankOf, 0)
    const marked = Array.from(root.querySelectorAll('.level-text-adapted')).map(
      (e) => e.textContent,
    )
    expect(marked).toEqual(['simple', 'précis'])
  })

  it('leaves a page without variants untouched', () => {
    const root = article('<p>texte</p>')
    showLevelText(root, rankOf, 2)
    expect(root.innerHTML).toBe('<p>texte</p>')
  })
})
