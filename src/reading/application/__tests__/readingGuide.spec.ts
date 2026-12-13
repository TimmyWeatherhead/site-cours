import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../domain/grades.ts'
import type { ReadingSettings } from '../../domain/readingSpeed.ts'
import {
  atReaderPace,
  hasReadingLevels,
  readingChoices,
  toReadingGuideDocument,
} from '../readingGuide.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'BAC+1'])
const reading: ReadingSettings = {
  reflectionMargin: 0.5,
  defaultWordsPerMinute: 200,
  wordsPerMinute: { '3ème': 100, Seconde: 150, 'BAC+1': 200 },
}

function guide() {
  return toReadingGuideDocument({
    scale,
    reading,
    courses: [
      { id: 'maths/a', title: 'A', grade: 'seconde', prerequisites: [], words: 1500 },
      { id: 'maths/b', title: 'B', grade: 'BAC+1', prerequisites: ['maths/a'], words: 4000 },
      { id: 'info/c', title: 'C', prerequisites: [], words: 400 },
    ],
    glossary: [],
  })
}

describe('toReadingGuideDocument', () => {
  it('gives the years, each course with the rank of its year, and the glossary', () => {
    const { document, unknownGrades } = guide()
    expect(unknownGrades).toEqual([])
    expect(document).toEqual({
      schemaVersion: 1,
      grades: [
        { id: '3eme', name: '3ème', rank: 0 },
        { id: 'seconde', name: 'Seconde', rank: 1 },
        { id: 'bac-1', name: 'BAC+1', rank: 2 },
      ],
      reading,
      courses: {
        'maths/a': { title: 'A', gradeRank: 1, prerequisites: [], words: 1500, minutes: 15 },
        'maths/b': {
          title: 'B',
          gradeRank: 2,
          prerequisites: ['maths/a'],
          words: 4000,
          minutes: 30,
        },
        'info/c': { title: 'C', gradeRank: null, prerequisites: [], words: 400, minutes: 3 },
      },
      glossary: [],
    })
  })

  it('reports a course whose year is not in the scale, and keeps it without year', () => {
    const { document, unknownGrades } = toReadingGuideDocument({
      scale,
      reading,
      courses: [{ id: 'x', title: 'X', grade: 'master', prerequisites: [], words: 200 }],
      glossary: [],
    })
    expect(unknownGrades).toEqual([{ courseId: 'x', grade: 'master' }])
    expect(document.courses.x?.gradeRank).toBeNull()
  })
})

describe('atReaderPace', () => {
  it('times every course at the pace of the reader, with the time to think', () => {
    const { document } = guide()
    const courses = atReaderPace(document, '3eme')
    expect(courses['maths/a']?.minutes).toBe(23)
    expect(courses['maths/b']?.minutes).toBe(60)
  })

  it('keeps the time of each course at its own year when the reader has none', () => {
    const { document } = guide()
    expect(atReaderPace(document, undefined)).toBe(document.courses)
  })
})

describe('hasReadingLevels', () => {
  const { document } = toReadingGuideDocument({
    scale,
    reading,
    courses: [
      { id: 'maths/a', title: 'A', grade: 'seconde', prerequisites: [], words: 10 },
      { id: 'maths/first', title: 'Premier', grade: '3ème', prerequisites: [], words: 10 },
      { id: 'info/c', title: 'C', prerequisites: [], words: 10 },
    ],
    glossary: [],
  })

  it('offers easier years only for a course with a year after the first one', () => {
    expect(hasReadingLevels(document, 'maths/a')).toBe(true)
    expect(hasReadingLevels(document, 'maths/first')).toBe(false)
    expect(hasReadingLevels(document, 'info/c')).toBe(false)
    expect(hasReadingLevels(document, 'absent')).toBe(false)
  })
})

describe('readingChoices', () => {
  const { scale: years } = createGradeScale([
    '3ème',
    'Seconde',
    'Première',
    'Terminale',
    'BAC+1',
    'BAC+2',
  ])
  const { document } = toReadingGuideDocument({
    scale: years,
    reading,
    courses: [
      { id: 'maths/but', title: 'BUT', grade: 'BAC+2', prerequisites: [], words: 10 },
      { id: 'maths/seconde', title: 'Seconde', grade: 'Seconde', prerequisites: [], words: 10 },
      { id: 'info/c', title: 'C', prerequisites: [], words: 10 },
    ],
    glossary: [],
  })

  it('lists the year of the course and the two years before it, easiest first', () => {
    const choices = readingChoices(document, 'maths/but', undefined)
    expect(choices.easier.map((grade) => grade.name)).toEqual(['Terminale', 'BAC+1'])
    expect(choices.course?.name).toBe('BAC+2')
    expect(choices.reader).toBeUndefined()
    expect(choices.readerRank).toBe(5)
  })

  it('keeps a year chosen among them', () => {
    const choices = readingChoices(document, 'maths/but', 'bac-1')
    expect(choices.reader?.name).toBe('BAC+1')
    expect(choices.readerRank).toBe(4)
  })

  it('reads at the easiest year offered for a reader of an easier year', () => {
    const choices = readingChoices(document, 'maths/but', '3eme')
    expect(choices.reader?.name).toBe('Terminale')
    expect(choices.readerRank).toBe(3)
  })

  it('reads at the year of the course for a reader of a later year', () => {
    const choices = readingChoices(document, 'maths/seconde', 'bac-2')
    expect(choices.easier.map((grade) => grade.name)).toEqual(['3ème'])
    expect(choices.reader).toBeUndefined()
    expect(choices.readerRank).toBe(1)
  })

  it('offers nothing for a course without a year', () => {
    const choices = readingChoices(document, 'info/c', 'seconde')
    expect(choices).toEqual({
      easier: [],
      course: undefined,
      reader: undefined,
      readerRank: undefined,
    })
  })
})
