import { describe, expect, it } from 'vitest'
import type { Note } from '../../domain/score.ts'
import { silentNotes } from '../silentNotes.ts'

const notes: Note[] = [
  { midi: 60, bar: 0, start: 0, length: 1 },
  { midi: 64, bar: 0, start: 1, length: 1 },
  { midi: 67, bar: 1, start: 2, length: 1 },
]

describe('silentNotes', () => {
  it('follows the score without sound, the notes struck in the last seconds with their age', () => {
    expect(silentNotes(notes, 3, 1.5, 10)).toEqual([
      { midi: 60, bar: 0, age: 1.5 },
      { midi: 64, bar: 0, age: 0.5 },
    ])
  })

  it('loops over the score and keeps the notes of the previous round', () => {
    expect(silentNotes(notes, 3, 3.5, 2)).toEqual([
      { midi: 67, bar: 1, age: 1.5 },
      { midi: 60, bar: 0, age: 0.5 },
    ])
  })

  it('draws nothing for an empty score', () => {
    expect(silentNotes([], 0, 4, 8)).toEqual([])
  })
})
