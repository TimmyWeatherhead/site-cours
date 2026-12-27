import { describe, expect, it } from 'vitest'
import { drawCoursePlan, ROOM_FOR_A_NAME } from '../coursePlan.ts'

const COUNTS = [104, 101, 70, 45, 42, 38, 22, 15]
const subjects = COUNTS.map((courseCount, index) => ({
  id: `s${index}`,
  name: `Matière ${index}`,
  courseCount,
}))
const PHONE = { width: 360, height: 520 }
const DESKTOP = { width: 1180, height: 576 }

describe('drawCoursePlan', () => {
  it.each([PHONE, DESKTOP])('gives each subject an area proportional to its courses', (frame) => {
    const total = COUNTS.reduce((sum, count) => sum + count, 0)
    const cells = drawCoursePlan(subjects, frame)
    expect(cells).toHaveLength(COUNTS.length)
    for (const { subject, width, height } of cells) {
      expect(width * height).toBeCloseTo(subject.courseCount / total, 10)
    }
  })

  it.each([PHONE, DESKTOP])('leaves every name enough room', (frame) => {
    for (const cell of drawCoursePlan(subjects, frame)) {
      expect(cell.width * frame.width).toBeGreaterThanOrEqual(ROOM_FOR_A_NAME.width)
      expect(cell.height * frame.height).toBeGreaterThanOrEqual(ROOM_FOR_A_NAME.height)
    }
  })

  it('leaves out a subject without course, and draws nothing without any', () => {
    const [first, second] = subjects
    const plan = drawCoursePlan([first!, { ...second!, courseCount: 0 }], PHONE)
    expect(plan).toEqual([{ subject: first, left: 0, top: 0, width: 1, height: 1 }])
    expect(drawCoursePlan([], PHONE)).toEqual([])
  })
})
