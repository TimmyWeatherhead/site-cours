import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../domain/grades.ts'
import type { GlossaryEntry } from '../../domain/glossary.ts'
import { explainTerms, toggleTermFrom } from '../explainTerms.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'Première', 'Terminale'])
const glossary: GlossaryEntry[] = [
  {
    id: 'derivee',
    term: 'Dérivée',
    forms: ['dérivée', 'nombre dérivé'],
    learnedAt: 'premiere',
    definitions: [
      { grade: '3eme', text: 'La pente de la courbe.' },
      { grade: 'premiere', text: 'La pente de la tangente.' },
    ],
    source: 'ISO 80000-2',
  },
  {
    id: 'fonction',
    term: 'Fonction',
    forms: ['fonction'],
    learnedAt: 'seconde',
    definitions: [{ grade: '3eme', text: 'Une machine à nombres.' }],
  },
]

function article(html: string): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML = html
  return root
}
const terms = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('.glossary-term')).map((term) => term.getAttribute('data-text'))

describe('explainTerms', () => {
  it('marks the notions the reader has not learned, once per section', () => {
    const root = article(
      '<p>La Dérivée et la fonction. Encore une dérivée.</p><h2>Suite</h2><p>Le nombre dérivé.</p>',
    )
    explainTerms(root, { glossary, scale, readerRank: 0 })
    expect(terms(root)).toEqual(['Dérivée', 'fonction', 'nombre dérivé'])
    expect(root.querySelector('p')?.textContent).toContain('Encore une dérivée.')
  })

  it('shows the definition written for the reader, with its year and its source', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: 1 })
    const pop = root.querySelector('.glossary-pop')
    expect(pop?.getAttribute('role')).toBe('tooltip')
    expect(pop?.textContent).toContain('La pente de la courbe.')
    expect(pop?.textContent).toContain('écrit pour : 3ème')
    expect(pop?.textContent).toContain('ISO 80000-2')
  })

  it('leaves alone a notion already learned, titles, links, code and formulas', () => {
    const root = article(
      '<h2>La dérivée</h2><p><a href="#">dérivée</a> <code>dérivée</code> <span class="katex">dérivée</span> fonction</p>',
    )
    explainTerms(root, { glossary, scale, readerRank: 1 })
    expect(terms(root)).toEqual([])
  })

  it('never marks part of a word', () => {
    const root = article('<p>Les fonctionnalités dérivées.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0 })
    expect(terms(root)).toEqual([])
  })

  it('starts again from the plain text when the year changes', () => {
    const root = article('<p>Une dérivée et une fonction.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0 })
    explainTerms(root, { glossary, scale, readerRank: 1 })
    expect(terms(root)).toEqual(['dérivée'])
    explainTerms(root, { glossary, scale, readerRank: undefined })
    expect(terms(root)).toEqual([])
    expect(root.innerHTML).toBe('<p>Une dérivée et une fonction.</p>')
  })
})

describe('toggleTermFrom', () => {
  it('opens the explanation of the term touched and closes the others', () => {
    const root = article('<p>Une dérivée et une fonction.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0 })
    const [first, second] = Array.from(root.querySelectorAll<HTMLElement>('.glossary-term'))
    toggleTermFrom(root, first!)
    expect(first?.getAttribute('aria-expanded')).toBe('true')
    toggleTermFrom(root, second!.querySelector('.glossary-word')!)
    expect(first?.getAttribute('aria-expanded')).toBe('false')
    expect(second?.getAttribute('aria-expanded')).toBe('true')
    toggleTermFrom(root, root.querySelector('p')!)
    expect(second?.getAttribute('aria-expanded')).toBe('false')
  })
})
