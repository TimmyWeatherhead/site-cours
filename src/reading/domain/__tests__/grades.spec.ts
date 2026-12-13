import { describe, expect, it } from 'vitest'
import { createGradeScale, findGrade, readableGrades, readerRankWithin } from '../grades.ts'

describe('createGradeScale', () => {
  it('reads the declared school years in order, easiest first', () => {
    const { scale, warnings } = createGradeScale(['3ème', 'Seconde', 'BAC+1'])
    expect(scale.grades).toEqual([
      { id: '3eme', name: '3ème', rank: 0 },
      { id: 'seconde', name: 'Seconde', rank: 1 },
      { id: 'bac-1', name: 'BAC+1', rank: 2 },
    ])
    expect(warnings).toEqual([])
  })

  it('gives an empty scale when nothing is declared', () => {
    expect(createGradeScale(undefined)).toEqual({ scale: { grades: [] }, warnings: [] })
  })

  it('warns about a number and about a duplicate year', () => {
    expect(createGradeScale(3).warnings).toEqual([{ code: 'invalid-grades', detail: '3' }])
    const { scale, warnings } = createGradeScale(['Seconde', 'seconde'])
    expect(scale.grades).toHaveLength(1)
    expect(warnings).toEqual([{ code: 'duplicate-grade', detail: 'seconde' }])
  })
})

describe('findGrade', () => {
  const { scale } = createGradeScale(['3ème', 'Terminale', 'BAC+1'])

  it('finds a year whatever its accents and capitals', () => {
    expect(findGrade(scale, '3eme')?.rank).toBe(0)
    expect(findGrade(scale, 'bac+1')?.name).toBe('BAC+1')
    expect(findGrade(scale, 'TERMINALE')?.id).toBe('terminale')
  })

  it('finds nothing for an unknown year', () => {
    expect(findGrade(scale, 'master')).toBeUndefined()
  })
})

describe('readableGrades', () => {
  const { scale } = createGradeScale([
    '3ème',
    'Seconde',
    'Première',
    'Terminale',
    'BAC+1',
    'BAC+2',
    'BAC+3',
  ])

  it('offers the year of the course and the two years before it, no later one', () => {
    expect(readableGrades(scale, 5, 2).map((grade) => grade.name)).toEqual([
      'Terminale',
      'BAC+1',
      'BAC+2',
    ])
  })

  it('stops at the first year of the scale', () => {
    expect(readableGrades(scale, 1, 2).map((grade) => grade.name)).toEqual(['3ème', 'Seconde'])
    expect(readableGrades(scale, 0, 2).map((grade) => grade.name)).toEqual(['3ème'])
  })

  it('offers nothing for a course outside the scale', () => {
    expect(readableGrades(scale, 9, 2)).toEqual([])
    expect(readableGrades(scale, -1, 2)).toEqual([])
  })
})

describe('readerRankWithin', () => {
  const range = { lowest: 3, highest: 5 }

  it('keeps a year of the range', () => {
    expect(readerRankWithin(range, 4)).toBe(4)
  })

  it('reads an easier year at the easiest year offered', () => {
    expect(readerRankWithin(range, 0)).toBe(3)
  })

  it('reads a later year, or no year, at the year of the course', () => {
    expect(readerRankWithin(range, 6)).toBe(5)
    expect(readerRankWithin(range, undefined)).toBe(5)
  })
})
