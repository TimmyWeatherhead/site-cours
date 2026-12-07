import { describe, expect, it } from 'vitest'
import { frequency, noteSequence, scoreLength, type Score, type Tuning } from '../score.ts'

const tuning: Tuning = { referenceMidi: 69, referenceHz: 440, notesPerOctave: 12 }
const score: Score = {
  id: 'essai',
  title: 'Essai',
  composer: 'Personne',
  stepSeconds: 0.25,
  stepsPerBar: 4,
  steps: 8,
  notes: [
    [0, 48, 4],
    [0, 60, 1],
    [1, 64, 1],
    [4, 67, 2],
  ],
}

describe('noteSequence', () => {
  it('dates each note in seconds from its step, with its length', () => {
    expect(noteSequence(score)).toEqual([
      { midi: 48, bar: 0, start: 0, length: 1 },
      { midi: 60, bar: 0, start: 0, length: 0.25 },
      { midi: 64, bar: 0, start: 0.25, length: 0.25 },
      { midi: 67, bar: 1, start: 1, length: 0.5 },
    ])
  })
})

describe('scoreLength', () => {
  it('gives the length of the excerpt in seconds, rests at the end included', () => {
    expect(scoreLength(score)).toBe(2)
  })
})

describe('frequency', () => {
  it('gives the reference note its frequency and doubles it at each octave', () => {
    expect(frequency(69, tuning)).toBe(440)
    expect(frequency(81, tuning)).toBe(880)
    expect(frequency(57, tuning)).toBe(220)
  })

  it('places middle C at about 261.6 Hz in equal temperament', () => {
    expect(frequency(60, tuning)).toBeCloseTo(261.63, 2)
  })
})
