import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { toReadingGuideDocument } from '../../application/readingGuide.ts'
import { createGradeScale } from '../../domain/grades.ts'
import { useReaderGrade } from '../readerGrade.ts'
import ReadingLevel from '../ReadingLevel.vue'

const { scale } = createGradeScale([
  '3ème',
  'Seconde',
  'Première',
  'Terminale',
  'BAC+1',
  'BAC+2',
  'BAC+3',
])
const { document: guide } = toReadingGuideDocument({
  scale,
  reading: { reflectionMargin: 0.5, defaultWordsPerMinute: 180, wordsPerMinute: {} },
  courses: [
    { id: 'maths/stocks', title: 'Stocks', grade: 'BAC+2', prerequisites: [], words: 900 },
    { id: 'maths/seconde', title: 'Seconde', grade: 'Seconde', prerequisites: [], words: 900 },
  ],
  glossary: [],
})

function optionsOf(courseId: string) {
  const wrapper = mount(ReadingLevel, {
    props: { guide, courseId },
    global: { stubs: { RouterLink: true } },
  })
  return {
    labels: wrapper.findAll('option').map((option) => option.text()),
    selected: (wrapper.find('select').element as HTMLSelectElement).value,
  }
}

describe('ReadingLevel', () => {
  beforeEach(() => useReaderGrade().choose(null))

  it('lists only the year of the course and the two years before it', () => {
    expect(optionsOf('maths/stocks').labels).toEqual([
      'Terminale',
      'BAC+1',
      'BAC+2 (classe du cours)',
    ])
  })

  it('stops at the first year of the scale', () => {
    expect(optionsOf('maths/seconde').labels).toEqual(['3ème', 'Seconde (classe du cours)'])
  })

  it('shows the easiest year offered to a reader of an easier year', () => {
    useReaderGrade().choose('3eme')
    expect(optionsOf('maths/stocks').selected).toBe('terminale')
  })

  it('shows the year of the course to a reader of a later year', () => {
    useReaderGrade().choose('bac-3')
    expect(optionsOf('maths/stocks').selected).toBe('')
  })
})
