import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../domain/grades.ts'
import { toReadingGuideDocument } from '../readingGuide.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'BAC+1'])

describe('toReadingGuideDocument', () => {
  it('gives the years, each course with the rank of its year, and the glossary', () => {
    const { document, unknownGrades } = toReadingGuideDocument({
      scale,
      courses: [
        { id: 'maths/a', title: 'A', grade: 'seconde', prerequisites: [], minutes: 12 },
        { id: 'maths/b', title: 'B', grade: 'BAC+1', prerequisites: ['maths/a'], minutes: 30 },
        { id: 'info/c', title: 'C', prerequisites: [], minutes: 5 },
      ],
      glossary: [],
    })
    expect(unknownGrades).toEqual([])
    expect(document).toEqual({
      schemaVersion: 1,
      grades: [
        { id: '3eme', name: '3ème', rank: 0 },
        { id: 'seconde', name: 'Seconde', rank: 1 },
        { id: 'bac-1', name: 'BAC+1', rank: 2 },
      ],
      courses: {
        'maths/a': { title: 'A', gradeRank: 1, prerequisites: [], minutes: 12 },
        'maths/b': { title: 'B', gradeRank: 2, prerequisites: ['maths/a'], minutes: 30 },
        'info/c': { title: 'C', gradeRank: null, prerequisites: [], minutes: 5 },
      },
      glossary: [],
    })
  })

  it('reports a course whose year is not in the scale, and keeps it without year', () => {
    const { document, unknownGrades } = toReadingGuideDocument({
      scale,
      courses: [{ id: 'x', title: 'X', grade: 'master', prerequisites: [], minutes: 1 }],
      glossary: [],
    })
    expect(unknownGrades).toEqual([{ courseId: 'x', grade: 'master' }])
    expect(document.courses.x?.gradeRank).toBeNull()
  })
})
