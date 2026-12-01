import { describe, expect, it } from 'vitest'
import type { CourseSummaryDocument } from '../contentDocuments.ts'
import { findVersions } from '../versions.ts'

const LEVELS = [
  { id: 'debutant', label: 'Débutant' },
  { id: 'avance', label: 'Avancé' },
]

const course = (
  name: string,
  series: string | null,
  level: string | null = null,
): CourseSummaryDocument => ({
  id: `informatique/python/${name}`,
  title: name.toUpperCase(),
  summary: null,
  tags: [],
  level: level === null ? null : { min: level, max: level },
  series,
  contentPath: `courses/informatique/python/${name}.json`,
})
const pooDebutant = course('poo-debutant', 'poo', 'debutant')
const pooAvance = course('poo-avance', 'poo', 'avance')
const tests = course('tests', null)
const typesA = course('types-a', 'types')

describe('findVersions', () => {
  it('gives the courses of the chapter in the same series, easiest level first', () => {
    const chapter = [pooAvance, tests, typesA, pooDebutant]
    expect(findVersions(chapter, pooAvance.id, LEVELS)).toEqual([pooDebutant, pooAvance])
  })

  it('keeps the chapter order between versions of the same level, and puts unknown levels last', () => {
    const first = course('poo-1', 'poo', 'debutant')
    const second = course('poo-2', 'poo', 'debutant')
    const unknown = course('poo-x', 'poo', 'inconnu')
    const none = course('poo-0', 'poo')
    expect(findVersions([none, unknown, first, second], first.id, LEVELS)).toEqual([
      first,
      second,
      unknown,
      none,
    ])
  })

  it('gives nothing for a course outside any series', () => {
    expect(findVersions([pooDebutant, tests, pooAvance], tests.id, LEVELS)).toEqual([])
  })

  it('gives nothing for the only course of its series', () => {
    expect(findVersions([pooDebutant, typesA], typesA.id, LEVELS)).toEqual([])
  })

  it('gives nothing for a course missing from the chapter', () => {
    expect(findVersions([pooDebutant, pooAvance], 'informatique/python/absent', LEVELS)).toEqual([])
  })
})
