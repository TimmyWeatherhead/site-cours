import { describe, expect, it } from 'vitest'
import {
  dueExercises,
  exercisesToRevise,
  forgetExercise,
  markExercise,
  NO_MARKS,
  plannedReminders,
  reminderOf,
  type ExerciseMarks,
} from '../exerciseMarks.ts'
import { dayOf, daysAfter } from '../reminders.ts'

const on = (day: string) => new Date(`${day}T18:00:00`)
const again = (day: string, id = 'a', marks: ExerciseMarks = NO_MARKS) =>
  markExercise(marks, id, 'again', on(day))

describe('reminders of the exercises', () => {
  it("counts in days of the visitor's calendar, across months and changes of hour", () => {
    expect(dayOf(new Date(2026, 11, 26, 23, 59))).toBe('2026-12-26')
    expect(daysAfter('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysAfter('2026-03-28', 3)).toBe('2026-03-31')
    expect(daysAfter('2026-10-24', 7)).toBe('2026-10-31')
  })

  it('brings an exercise back after 1, 3, 7 then 21 days, then never', () => {
    let marks = again('2026-12-01')
    const days = ['2026-12-02', '2026-12-05', '2026-12-12', '2027-01-02']
    for (const [passes, day] of days.entries()) {
      expect(reminderOf(marks, 'a')).toEqual({ passes, dueOn: day })
      expect(dueExercises(marks, daysAfter(day, -1))).toEqual([])
      expect(dueExercises(marks, day)).toEqual(['a'])
      marks = markExercise(marks, 'a', 'passed', on(day))
    }
    expect(reminderOf(marks, 'a')).toEqual({ passes: 4, dueOn: null })
    expect(dueExercises(marks, '2030-01-01')).toEqual([])
    expect(plannedReminders(marks)).toEqual([])
  })

  it('counts the next days from the day it was done, when it was late', () => {
    const marks = markExercise(again('2026-12-01'), 'a', 'passed', on('2026-12-20'))
    expect(reminderOf(marks, 'a')).toEqual({ passes: 1, dueOn: '2026-12-23' })
  })

  it('keeps the day of an exercise passed before it, but no longer « À revoir »', () => {
    let marks = again('2026-12-01')
    for (let time = 0; time < 3; time++) {
      marks = markExercise(marks, 'a', 'passed', on('2026-12-01'))
    }
    expect(exercisesToRevise(marks)).toEqual([])
    expect(reminderOf(marks, 'a')).toEqual({ passes: 0, dueOn: '2026-12-02' })
  })

  it('goes back to the first day once « À revoir » again, even learned', () => {
    let marks = markExercise(again('2026-12-01'), 'a', 'passed', on('2026-12-02'))
    marks = again('2026-12-05', 'a', marks)
    expect(reminderOf(marks, 'a')).toEqual({ passes: 0, dueOn: '2026-12-06' })
  })

  it('never brings back an exercise passed at once', () => {
    const marks = markExercise(NO_MARKS, 'a', 'passed', on('2026-12-01'))
    expect(reminderOf(marks, 'a')).toBeUndefined()
    expect(plannedReminders(marks)).toEqual([])
  })

  it('reminds of the marks given before the reminders existed, from their date', () => {
    const old: ExerciseMarks = {
      a: { mark: 'again', markedAt: on('2026-12-26').toISOString() },
      b: { mark: 'passed', markedAt: on('2026-12-26').toISOString() },
    }
    expect(plannedReminders(old)).toEqual([{ exerciseId: 'a', dueOn: '2026-12-27' }])
  })

  it('puts the most overdue first, and forgets the one no longer wanted', () => {
    let marks = again('2026-12-10', 'late')
    marks = again('2026-12-01', 'later', marks)
    expect(dueExercises(marks, '2026-12-20')).toEqual(['later', 'late'])
    marks = forgetExercise(marks, 'later')
    expect(dueExercises(marks, '2026-12-20')).toEqual(['late'])
    expect(exercisesToRevise(marks)).toEqual(['late'])
  })
})
