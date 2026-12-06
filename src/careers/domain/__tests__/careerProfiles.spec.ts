import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../../reading/domain/grades.ts'
import { readCareerProfiles } from '../careerProfiles.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'Première', 'Terminale', 'BAC+1', 'BAC+2'])

const PROFILES = `# Profils métier

Texte libre avant la première entrée.

## Secteur : Aéronautique

- description : Pièces de sécurité.
- cours : [Fiabilité](mathematiques/fil-4/fiabilite.md)
- cours : [Estimation](mathematiques/fil-4/estimation.md)

## Fonction : Méthodes

- famille : Industrie
- cours : [Torseurs](mathematiques/fil-2/torseurs.md)
- à venir : Statique et résistance des matériaux

## Poste : Technicien supérieur

- description : BTS ou BUT.
- classe visée : bac+2
`

describe('readCareerProfiles', () => {
  it('reads the sectors, functions and posts with their courses as written', () => {
    const { profiles, warnings } = readCareerProfiles(PROFILES, scale)
    expect(warnings).toEqual([])
    expect(profiles).toEqual({
      sectors: [
        {
          id: 'aeronautique',
          name: 'Aéronautique',
          description: 'Pièces de sécurité.',
          courses: ['mathematiques/fil-4/fiabilite.md', 'mathematiques/fil-4/estimation.md'],
          upcoming: [],
        },
      ],
      functions: [
        {
          id: 'methodes',
          name: 'Méthodes',
          family: 'Industrie',
          courses: ['mathematiques/fil-2/torseurs.md'],
          upcoming: ['Statique et résistance des matériaux'],
        },
      ],
      posts: [
        {
          id: 'technicien-superieur',
          name: 'Technicien supérieur',
          description: 'BTS ou BUT.',
          targetGrade: 'bac-2',
          courses: [],
          upcoming: [],
        },
      ],
    })
  })

  it('reads the sub-domain of a function inside its family', () => {
    const text = PROFILES.replace(
      '- famille : Industrie\n',
      '- famille : Industrie\n- sous-famille : Production\n',
    )
    const { profiles, warnings } = readCareerProfiles(text, scale)
    expect(warnings).toEqual([])
    expect(profiles.functions[0]).toMatchObject({ family: 'Industrie', subfamily: 'Production' })
  })

  it('skips a title of an unknown kind and its lines', () => {
    const text = PROFILES.replace('## Poste : Technicien supérieur', '## Métier : Technicien')
    const { profiles, warnings } = readCareerProfiles(text, scale)
    expect(profiles.posts).toEqual([])
    expect(warnings).toEqual([{ code: 'unknown-career-kind', line: 17, detail: 'Métier' }])
  })

  it('skips a function without family', () => {
    const { profiles, warnings } = readCareerProfiles(
      PROFILES.replace('- famille : Industrie\n', ''),
      scale,
    )
    expect(profiles.functions).toEqual([])
    expect(warnings).toEqual([{ code: 'missing-family', line: 11, detail: 'Méthodes' }])
  })

  it('warns about a key of another kind, a line without key, a course without link', () => {
    const text = PROFILES.replace('- description : Pièces de sécurité.', '- famille : Industrie')
      .replace('- description : BTS ou BUT.', '- BTS ou BUT')
      .replace('[Torseurs](mathematiques/fil-2/torseurs.md)', 'Torseurs')
    const { profiles, warnings } = readCareerProfiles(text, scale)
    expect(warnings).toEqual([
      { code: 'unknown-career-key', line: 7, detail: 'famille' },
      { code: 'invalid-career-line', line: 14, detail: 'Torseurs' },
      { code: 'invalid-career-line', line: 19, detail: '- BTS ou BUT' },
    ])
    expect(profiles.functions[0]?.courses).toEqual([])
  })

  it('ignores a target year that is not in the scale, with a warning', () => {
    const { profiles, warnings } = readCareerProfiles(PROFILES.replace('bac+2', 'BTS'), scale)
    expect(profiles.posts[0]).not.toHaveProperty('targetGrade')
    expect(warnings).toEqual([{ code: 'unknown-grade', line: 20, detail: 'BTS' }])
  })

  it('keeps the first of two entries with the same name', () => {
    const text = `${PROFILES}\n## Secteur : aéronautique\n\n- cours : [X](x.md)\n`
    const { profiles, warnings } = readCareerProfiles(text, scale)
    expect(profiles.sectors).toHaveLength(1)
    expect(warnings).toEqual([{ code: 'duplicate-career', line: 22, detail: 'aéronautique' }])
  })
})
