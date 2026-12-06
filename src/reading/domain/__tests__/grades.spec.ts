import { describe, expect, it } from 'vitest'
import { createGradeScale, findGrade } from '../grades.ts'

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
