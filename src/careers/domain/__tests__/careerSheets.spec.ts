import { describe, expect, it } from 'vitest'
import { careerSheets, type RevisionSheet } from '../careerSheets.ts'

const sheet = (id: string, subject: string, gradeRank: number | null): RevisionSheet => ({
  id,
  title: id,
  subject,
  gradeRank,
})
const SHEETS = [
  sheet('maths/tips/seconde', 'maths', 1),
  sheet('maths/tips/3eme', 'maths', 0),
  sheet('physique/tips/3eme', 'physique', 0),
  sheet('maths/tips/memo-vecteurs', 'maths', 1),
  sheet('maths/tips/memo-pythagore', 'maths', 0),
]
const STEPS = [
  { id: 'maths/fil-2/pythagore', subject: 'maths', gradeRank: 0 },
  { id: 'maths/fil-2/vecteurs', subject: 'maths', gradeRank: 1 },
]

describe('careerSheets', () => {
  it('keeps the tips of the subjects and school years of the roadmap, easiest first', () => {
    expect(careerSheets(STEPS, SHEETS).tips.map(({ id }) => id)).toEqual([
      'maths/tips/3eme',
      'maths/tips/seconde',
    ])
  })

  it('keeps the memo of each course of the roadmap, in the order of the courses', () => {
    expect(careerSheets(STEPS, SHEETS).memos.map(({ id }) => id)).toEqual([
      'maths/tips/memo-pythagore',
      'maths/tips/memo-vecteurs',
    ])
  })

  it('never takes the memo of a course of another subject', () => {
    const steps = [{ id: 'physique/fil-1/vecteurs', subject: 'physique', gradeRank: 0 }]
    expect(careerSheets(steps, SHEETS).memos).toEqual([])
  })
})
