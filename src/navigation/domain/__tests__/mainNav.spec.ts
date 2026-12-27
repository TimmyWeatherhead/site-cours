import { describe, expect, it } from 'vitest'
import { MAIN_ENTRIES, mainEntryOfPath } from '../mainNav.ts'

describe('the four entries of the site (N5)', () => {
  it('are always the same, in the same order', () => {
    expect(MAIN_ENTRIES.map((entry) => entry.label)).toEqual([
      'Cours',
      "S'entraîner",
      'Réviser',
      'Chercher',
    ])
  })

  it.each([
    ['/', 'courses'],
    ['/matiere/physique', 'courses'],
    ['/cours/physique/ondes/son', 'courses'],
    ['/parcours', 'courses'],
    ['/s-entrainer', 'training'],
    ['/reviser', 'review'],
    ['/recherche', 'search'],
    ['/mentions-legales', undefined],
    ['/projet-industriel', undefined],
  ])('the page %s belongs to %s', (path, entry) => {
    expect(mainEntryOfPath(path)).toBe(entry)
  })
})
