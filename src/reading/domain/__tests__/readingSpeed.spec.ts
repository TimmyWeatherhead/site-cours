import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../grades.ts'
import { readingMinutesFor, speedFor, type ReadingSettings } from '../readingSpeed.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'Terminale'])
const settings: ReadingSettings = {
  reflectionMargin: 0.5,
  defaultWordsPerMinute: 200,
  wordsPerMinute: { '3ème': 120, Terminale: 180 },
}

describe('speedFor', () => {
  it('reads at the pace written for the school year, whatever its spelling', () => {
    expect(speedFor('3eme', scale, settings)).toBe(120)
    expect(speedFor('terminale', scale, settings)).toBe(180)
  })

  it('reads at the default pace without a year, or for a year without a pace', () => {
    expect(speedFor(undefined, scale, settings)).toBe(200)
    expect(speedFor('seconde', scale, settings)).toBe(200)
  })
})

describe('readingMinutesFor', () => {
  it('adds the time to think to the time to read', () => {
    expect(readingMinutesFor(1200, 120, 0.5)).toBe(15)
    expect(readingMinutesFor(1200, 200, 0)).toBe(6)
  })

  it('never says less than one minute', () => {
    expect(readingMinutesFor(10, 200, 0.5)).toBe(1)
  })
})
