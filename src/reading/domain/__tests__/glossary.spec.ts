import { describe, expect, it } from 'vitest'
import { definitionFor, needsExplanation, readGlossary } from '../glossary.ts'
import { createGradeScale } from '../grades.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'Première', 'Terminale', 'BAC+1'])

const GLOSSARY = `# Glossaire

Les notions expliquées au lecteur.

## Dérivée

- formes : dérivée, dérivées, nombre dérivé
- apprise en : Première
- 3ème : La pente de la courbe en un point.
- Première : La pente de la tangente en a.
- source : ISO 80000-2
- lien : https://www.iso.org/fr/standard/64973.html

## Tangente

- apprise en : premiere
- seconde : La droite qui frôle la courbe.
`

describe('readGlossary', () => {
  it('reads each entry: its words, its year and its definitions by year', () => {
    const { entries, warnings } = readGlossary(GLOSSARY, scale)
    expect(warnings).toEqual([])
    expect(entries).toEqual([
      {
        id: 'derivee',
        term: 'Dérivée',
        forms: ['dérivée', 'dérivées', 'nombre dérivé'],
        learnedAt: 'premiere',
        definitions: [
          { grade: '3eme', text: 'La pente de la courbe en un point.' },
          { grade: 'premiere', text: 'La pente de la tangente en a.' },
        ],
        source: 'ISO 80000-2',
        link: 'https://www.iso.org/fr/standard/64973.html',
      },
      {
        id: 'tangente',
        term: 'Tangente',
        forms: ['Tangente'],
        learnedAt: 'premiere',
        definitions: [{ grade: 'seconde', text: 'La droite qui frôle la courbe.' }],
      },
    ])
  })

  it('keeps only a secure web address as the link to the standard', () => {
    const { entries, warnings } = readGlossary(
      '## Pente\n- apprise en : Seconde\n- Seconde : A\n- lien : javascript:alert(1)\n',
      scale,
    )
    expect(entries[0]?.link).toBeUndefined()
    expect(warnings).toEqual([{ code: 'invalid-link', line: 4, detail: 'javascript:alert(1)' }])
  })

  it('keeps definitions in the order of the years, whatever the order written', () => {
    const { entries } = readGlossary(
      '## Pente\n- apprise en : Seconde\n- Terminale : B\n- 3ème : A\n',
      scale,
    )
    expect(entries[0]?.definitions.map((definition) => definition.grade)).toEqual([
      '3eme',
      'terminale',
    ])
  })

  it('skips an entry without year or without definition, with a warning on its line', () => {
    const { entries, warnings } = readGlossary(
      '## Sans année\n- 3ème : Texte.\n\n## Sans définition\n- apprise en : Seconde\n',
      scale,
    )
    expect(entries).toEqual([])
    expect(warnings).toEqual([
      { code: 'missing-learned-grade', line: 1, detail: 'Sans année' },
      { code: 'missing-definition', line: 4, detail: 'Sans définition' },
    ])
  })

  it('warns about an unknown year, an unknown line and a term written twice', () => {
    const { entries, warnings } = readGlossary(
      '## Pente\n- apprise en : Master\n- 3ème : A\n\n## Aire\n- apprise en : 3ème\n- 3ème : B\n- texte libre\n\n## aire\n- apprise en : 3ème\n- 3ème : C\n',
      scale,
    )
    expect(entries.map((entry) => entry.id)).toEqual(['aire'])
    expect(warnings).toEqual([
      { code: 'unknown-grade', line: 2, detail: 'Master' },
      { code: 'invalid-glossary-line', line: 8, detail: '- texte libre' },
      { code: 'duplicate-term', line: 10, detail: 'aire' },
    ])
  })
})

describe('needsExplanation and definitionFor', () => {
  const entry = readGlossary(GLOSSARY, scale).entries[0]!
  const rank = (name: string) => scale.grades.find((grade) => grade.name === name)!.rank

  it('explains a notion only to a reader in a year before the one where it is learned', () => {
    expect(needsExplanation(entry, rank('Seconde'), scale)).toBe(true)
    expect(needsExplanation(entry, rank('Première'), scale)).toBe(false)
    expect(needsExplanation(entry, rank('BAC+1'), scale)).toBe(false)
  })

  it('gives the definition written for the latest year the reader has reached', () => {
    expect(definitionFor(entry, rank('3ème'), scale)?.text).toBe(
      'La pente de la courbe en un point.',
    )
    expect(definitionFor(entry, rank('Seconde'), scale)?.text).toBe(
      'La pente de la courbe en un point.',
    )
    expect(definitionFor(entry, rank('Terminale'), scale)?.text).toBe(
      'La pente de la tangente en a.',
    )
  })

  it('falls back on the simplest definition for a reader before all of them', () => {
    const tangent = readGlossary(GLOSSARY, scale).entries[1]!
    expect(definitionFor(tangent, rank('3ème'), scale)?.text).toBe('La droite qui frôle la courbe.')
  })
})
