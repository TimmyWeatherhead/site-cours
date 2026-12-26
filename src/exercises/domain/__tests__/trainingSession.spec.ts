import { describe, expect, it } from 'vitest'
import { exercisesToRevise, markExercise, NO_MARKS } from '../exerciseMarks.ts'
import {
  answerExercise,
  currentExercise,
  drawExercises,
  exercisesWith,
  keepPublished,
  startSession,
  writeDraft,
} from '../trainingSession.ts'

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

describe('training session', () => {
  it.each([0, 0.5, 0.999])('draws five exercises without repeating one (%s)', (value) => {
    const drawn = drawExercises([...ids, 'a', 'b'], () => value)
    expect(drawn).toHaveLength(5)
    expect(new Set(drawn).size).toBe(5)
  })

  it('takes them all when there are fewer than five', () => {
    expect([...drawExercises(['a', 'b'], () => 0.7)].sort()).toEqual(['a', 'b'])
    expect(drawExercises([], () => 0)).toEqual([])
  })

  it('goes from one exercise to the next, marked or passed over, then ends', () => {
    let session = startSession(['a', 'b', 'c'])
    expect(currentExercise(session)).toBe('a')
    session = answerExercise(session, 'passed')
    session = answerExercise(session, 'skipped')
    expect(currentExercise(session)).toBe('c')
    session = answerExercise(session, 'again')
    expect(currentExercise(session)).toBeUndefined()
    expect(answerExercise(session, 'passed')).toBe(session)
    expect(exercisesWith(session, 'passed')).toEqual(['a'])
    expect(exercisesWith(session, 'again')).toEqual(['c'])
  })

  it('leaves out an exercise taken out of the courses, with its outcome', () => {
    const session = answerExercise(answerExercise(startSession(['a', 'b', 'c']), 'again'), 'passed')
    expect(keepPublished(session, (id) => id !== 'a')).toEqual({
      exerciseIds: ['b', 'c'],
      outcomes: ['passed'],
    })
  })
})

describe('what the visitor writes', () => {
  it('stays with its exercise, and is forgotten at the next one', () => {
    const session = writeDraft(startSession(['a', 'b']), 'x = 3')
    expect(session.draft).toBe('x = 3')
    expect(keepPublished(session, () => true).draft).toBe('x = 3')
    expect(keepPublished(session, (id) => id !== 'a')).not.toHaveProperty('draft')
    expect(writeDraft(session, '')).not.toHaveProperty('draft')
    expect(answerExercise(session, 'passed')).not.toHaveProperty('draft')
  })

  it('is not kept once the session is over', () => {
    const over = answerExercise(startSession(['a']), 'passed')
    expect(writeDraft(over, 'x = 3')).toBe(over)
  })
})

describe('marks of the exercises', () => {
  it('lists those to do again, oldest first, until they are passed', () => {
    let marks = markExercise(NO_MARKS, 'b', 'again', new Date('2026-12-02'))
    marks = markExercise(marks, 'a', 'again', new Date('2026-12-01'))
    marks = markExercise(marks, 'c', 'passed', new Date('2026-12-01'))
    expect(exercisesToRevise(marks)).toEqual(['a', 'b'])
    marks = markExercise(marks, 'a', 'passed', new Date('2026-12-03'))
    expect(exercisesToRevise(marks)).toEqual(['b'])
    expect(marks.a?.markedAt).toBe('2026-12-03T00:00:00.000Z')
  })
})
