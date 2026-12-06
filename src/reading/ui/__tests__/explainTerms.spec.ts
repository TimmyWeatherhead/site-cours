import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../domain/grades.ts'
import type { GlossaryEntry } from '../../domain/glossary.ts'
import { describeTerms, explainTerms, toggleTermFrom } from '../explainTerms.ts'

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
    link: 'https://www.iso.org/fr/standard/64973.html',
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
  it('marks every notion of the glossary once per section and counts each use', () => {
    const root = article(
      '<p>La Dérivée et la fonction. Encore une dérivée.</p><h2>Suite</h2><p>Le nombre dérivé.</p>',
    )
    const counts = explainTerms(root, { glossary, scale, readerRank: 0, courseRank: 2 })
    expect(terms(root)).toEqual(['Dérivée', 'fonction', 'nombre dérivé'])
    expect(root.querySelector('p')?.textContent).toContain('Encore une dérivée.')
    expect(counts.map(({ entry, count }) => [entry.id, count])).toEqual([
      ['derivee', 3],
      ['fonction', 1],
    ])
  })

  it('shows the definition written for the reader, with its level and its source', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: 1, courseRank: 2 })
    const pop = root.querySelector('.glossary-pop')
    expect(pop?.getAttribute('role')).toBe('tooltip')
    expect(pop?.textContent).toContain('La pente de la courbe.')
    expect(pop?.querySelector('.glossary-level')?.textContent).toContain('niveau 3ème')
    expect(pop?.querySelector('.glossary-source')?.textContent).toContain('source : ISO 80000-2')
  })

  it('links the source to the page of the standard, opened in a new tab', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: 1, courseRank: 2 })
    const link = root.querySelector<HTMLAnchorElement>('.glossary-source a')
    expect(link?.getAttribute('href')).toBe('https://www.iso.org/fr/standard/64973.html')
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link?.getAttribute('aria-label')).toBe('Ouvrir la norme ISO 80000-2 (nouvel onglet)')
    expect(link?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    // The link sits beside the word, never inside its button.
    expect(link?.closest('button')).toBeNull()
  })

  it('flags a notion the reader has not learned yet', () => {
    const root = article('<p>Une dérivée et une fonction.</p>')
    explainTerms(root, { glossary, scale, readerRank: 1, courseRank: 2 })
    const flagged = Array.from(root.querySelectorAll('.glossary-term--new')).map((term) =>
      term.getAttribute('data-text'),
    )
    expect(flagged).toEqual(['dérivée'])
    expect(root.querySelector('.glossary-term--new .glossary-pop')?.textContent).toContain(
      'nouveau pour ta classe',
    )
  })

  it('read at the level of the course, gives the definition of its year and flags nothing', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: undefined, courseRank: 3 })
    expect(root.querySelector('.glossary-pop')?.textContent).toContain('La pente de la tangente.')
    expect(root.querySelector('.glossary-term--new')).toBeNull()
  })

  it('without a year at all, gives the most advanced definition', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: undefined, courseRank: undefined })
    expect(root.querySelector('.glossary-pop')?.textContent).toContain('La pente de la tangente.')
  })

  it('leaves alone titles, links, code and formulas, and does not count them', () => {
    const root = article(
      '<h2>La dérivée</h2><p><a href="#">dérivée</a> <code>dérivée</code> <span class="katex">dérivée</span></p>',
    )
    expect(explainTerms(root, { glossary, scale, readerRank: 0, courseRank: 2 })).toEqual([])
    expect(terms(root)).toEqual([])
  })

  it('never marks part of a word', () => {
    const root = article('<p>Les fonctionnalités dérivées.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0, courseRank: 2 })
    expect(terms(root)).toEqual([])
  })

  it('starts again from the plain text when the year changes', () => {
    const root = article('<p>Une dérivée et une fonction.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0, courseRank: 2 })
    explainTerms(root, { glossary, scale, readerRank: 1, courseRank: 2 })
    expect(terms(root)).toEqual(['dérivée', 'fonction'])
    explainTerms(root, { glossary: [], scale, readerRank: undefined, courseRank: 2 })
    expect(terms(root)).toEqual([])
    expect(root.innerHTML).toBe('<p>Une dérivée et une fonction.</p>')
  })
})

describe('toggleTermFrom', () => {
  it('opens the explanation of the term touched and closes the others', () => {
    const root = article('<p>Une dérivée et une fonction.</p>')
    explainTerms(root, { glossary, scale, readerRank: 0, courseRank: 2 })
    const [first, second] = Array.from(root.querySelectorAll<HTMLElement>('.glossary-term'))
    const expanded = (term: HTMLElement | undefined) =>
      term?.querySelector('button')?.getAttribute('aria-expanded')
    toggleTermFrom(root, first!)
    expect(expanded(first)).toBe('true')
    expect(first?.classList.contains('glossary-term--open')).toBe(true)
    toggleTermFrom(root, second!.querySelector('.glossary-word')!)
    expect(expanded(first)).toBe('false')
    expect(expanded(second)).toBe('true')
    toggleTermFrom(root, root.querySelector('p')!)
    expect(expanded(second)).toBe('false')
    expect(second?.classList.contains('glossary-term--open')).toBe(false)
  })

  it('leaves the explanation open when the reader touches inside it, to follow the source link', () => {
    const root = article('<p>Une dérivée.</p>')
    explainTerms(root, { glossary, scale, readerRank: 1, courseRank: 2 })
    const term = root.querySelector<HTMLElement>('.glossary-term')!
    toggleTermFrom(root, term)
    toggleTermFrom(root, term.querySelector('.glossary-source a')!)
    expect(term.querySelector('button')?.getAttribute('aria-expanded')).toBe('true')
  })
})

describe('describeTerms', () => {
  it('gives each counted notion with the definition shown in the text', () => {
    const counts = [
      { entry: glossary[0]!, count: 3 },
      { entry: glossary[1]!, count: 1 },
    ]
    expect(describeTerms(counts, { glossary, scale, readerRank: 1, courseRank: 2 })).toEqual([
      {
        id: 'derivee',
        term: 'Dérivée',
        count: 3,
        definition: 'La pente de la courbe.',
        year: '3ème',
        source: 'ISO 80000-2',
        link: 'https://www.iso.org/fr/standard/64973.html',
        fresh: true,
      },
      {
        id: 'fonction',
        term: 'Fonction',
        count: 1,
        definition: 'Une machine à nombres.',
        year: '3ème',
        fresh: false,
      },
    ])
  })
})
