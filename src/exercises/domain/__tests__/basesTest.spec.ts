import { describe, expect, it } from 'vitest'
import { basesResult, drawBasesTest } from '../basesTest.ts'
import { answerExercise, keepPublished, startSession, type Outcome } from '../trainingSession.ts'

const first = () => 0
/** Exercises of a course, by their difficulties: « a1 », « a2 »… */
const course = (name: string, ...difficulties: (number | null)[]) =>
  difficulties.map((difficulty, index) => ({ id: `${name}${index + 1}`, difficulty }))

describe('drawing the test of the bases', () => {
  it('takes one easy exercise of each course to read before', () => {
    const drawn = drawBasesTest([course('a', 5, 1), course('b', 4, 2), course('c', 3, 1)], first)
    expect(drawn).toEqual(['a2', 'b2', 'c2'])
  })

  it('completes to three when there are fewer courses, and stops at five', () => {
    expect(drawBasesTest([course('a', 1, 2, 3, 4)], first)).toEqual(['a1', 'a2', 'a3'])
    expect(drawBasesTest([course('a', 1, 2), course('b', 1)], first)).toEqual(['a1', 'b1', 'a2'])
    const seven = [...'abcdefg'].map((name) => course(name, 1))
    expect(drawBasesTest(seven, first)).toEqual(['a1', 'b1', 'c1', 'd1', 'e1'])
  })

  it('takes what there is, the easiest first and those without difficulty last', () => {
    expect(drawBasesTest([course('a', null, 5, 4)], first)).toEqual(['a3', 'a2', 'a1'])
    expect(drawBasesTest([course('a', 3), []], first)).toEqual(['a1'])
    expect(drawBasesTest([[], []], first)).toEqual([])
  })

  it('draws among exercises equally easy', () => {
    const last = () => 0.99
    expect(drawBasesTest([course('a', 1, 2, 1, 3)], last)).toEqual(['a3', 'a2', 'a1'])
  })

  it('takes other exercises the next time, unless they are much harder', () => {
    const next = (...difficulties: number[]) =>
      drawBasesTest([course('a', ...difficulties)], first, ['a1'])[0]
    expect(next(1, 2)).toBe('a2')
    expect(next(1, 3)).toBe('a2')
    expect(next(1, 5)).toBe('a1')
  })
})

describe('result of the test of the bases', () => {
  const result = (...outcomes: Outcome[]) =>
    basesResult(
      outcomes.reduce(answerExercise, startSession(['a#1', 'b#1', 'a#2'], 'x')),
      (id) => id.split('#')[0],
    )

  it('is ready only when every exercise is passed', () => {
    expect(result('passed', 'passed', 'passed').verdict).toBe('ready')
    expect(result('passed', 'skipped', 'passed')).toEqual({
      verdict: 'unchecked',
      coursesToRead: [],
      unchecked: ['b#1'],
    })
  })

  it('names each course to read again once, and no other', () => {
    expect(result('again', 'passed', 'again')).toEqual({
      verdict: 'read-again',
      coursesToRead: ['a'],
      unchecked: [],
    })
  })

  it('still belongs to its course once an exercise is withdrawn', () => {
    const session = keepPublished(startSession(['a#1', 'b#1'], 'x'), (id) => id !== 'a#1')
    expect(session).toEqual({ exerciseIds: ['b#1'], outcomes: [], basesFor: 'x' })
  })
})
