import { describe, expect, it } from 'vitest'
import { savedDataLines } from '../savedData.ts'

describe('what the site keeps for the visitor (N8)', () => {
  it('counts the courses, the marked exercises and the favorites, and names the year', () => {
    const lines = savedDataLines({ courses: 6, exercises: 1, favorites: 2, grade: 'Terminale' })
    expect(lines.map((line) => `${line.label} : ${line.value}`)).toEqual([
      'Progression : 6 cours ouverts',
      'Notes et rappels : 1 exercice noté',
      'Favoris : 2 cours',
      'Classe : Terminale',
    ])
  })

  it('says when nothing is kept yet', () => {
    const lines = savedDataLines({ courses: 0, exercises: 0, favorites: 0, grade: undefined })
    expect(lines.map((line) => line.value)).toEqual([
      'rien pour le moment',
      'rien pour le moment',
      'rien pour le moment',
      'toutes',
    ])
  })
})
