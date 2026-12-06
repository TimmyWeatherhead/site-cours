import { describe, expect, it } from 'vitest'
import { readingPath, type GuideCourse } from '../readingPath.ts'

/** Ranks: 0 3ème, 1 Seconde, 2 Première, 3 Terminale, 4 BAC+1. */
const courses: Record<string, GuideCourse> = {
  proportions: { title: 'Proportionnalité', gradeRank: 0, prerequisites: [], minutes: 25 },
  references: {
    title: 'Fonctions de référence',
    gradeRank: 1,
    prerequisites: ['proportions'],
    minutes: 30,
  },
  derivation: { title: 'Dérivation', gradeRank: 2, prerequisites: ['references'], minutes: 35 },
  exponentielle: {
    title: 'Exponentielle',
    gradeRank: 3,
    prerequisites: ['derivation'],
    minutes: 30,
  },
  differentielles: {
    title: 'Différentielles',
    gradeRank: 4,
    prerequisites: ['exponentielle', 'derivation', 'sans-classe'],
    minutes: 40,
  },
  'sans-classe': { title: 'Sans classe', gradeRank: null, prerequisites: [], minutes: 10 },
}

describe('readingPath', () => {
  it('lists every earlier course from the year of the reader, easiest first, with the time', () => {
    expect(readingPath('differentielles', courses, 1)).toEqual({
      steps: [
        { id: 'references', title: 'Fonctions de référence', minutes: 30 },
        { id: 'derivation', title: 'Dérivation', minutes: 35 },
        { id: 'exponentielle', title: 'Exponentielle', minutes: 30 },
      ],
      minutes: 95,
    })
  })

  it('starts at the year of the reader: a course of an earlier year is known', () => {
    expect(readingPath('differentielles', courses, 3).steps.map((step) => step.id)).toEqual([
      'exponentielle',
    ])
  })

  it('is empty for a reader at the year of the course or above, or a course without year', () => {
    expect(readingPath('differentielles', courses, 4).steps).toEqual([])
    expect(readingPath('sans-classe', courses, 0).steps).toEqual([])
    expect(readingPath('inconnu', courses, 0).steps).toEqual([])
  })

  it('never loops on prerequisites that lead back to the course', () => {
    const loop: Record<string, GuideCourse> = {
      a: { title: 'A', gradeRank: 2, prerequisites: ['b'], minutes: 5 },
      b: { title: 'B', gradeRank: 1, prerequisites: ['a'], minutes: 5 },
    }
    expect(readingPath('a', loop, 0).steps.map((step) => step.id)).toEqual(['b'])
  })
})
