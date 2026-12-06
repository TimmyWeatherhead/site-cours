import { describe, expect, it } from 'vitest'
import { frequency, noteSequence, type Score, type Tuning } from '../score.ts'

const tuning: Tuning = { referenceMidi: 69, referenceHz: 440, notesPerOctave: 12 }
const score: Score = {
  id: 'essai',
  title: 'Essai',
  composer: 'Personne',
  stepSeconds: 0.25,
  pattern: [0, 1, 2, 1],
  repeats: 2,
  bars: [
    [60, 64, 67],
    [62, 65, 69],
  ],
}

describe('noteSequence', () => {
  it('plays each bar in the order of the pattern, as many times as asked', () => {
    expect(noteSequence(score).map((note) => note.midi)).toEqual([
      60, 64, 67, 64, 60, 64, 67, 64, 62, 65, 69, 65, 62, 65, 69, 65,
    ])
  })

  it('dates each note by its step and tells its bar', () => {
    const notes = noteSequence(score)
    expect(notes[0]).toEqual({ midi: 60, bar: 0, start: 0 })
    expect(notes[9]).toEqual({ midi: 65, bar: 1, start: 2.25 })
  })

  it('skips a step of the pattern that the bar does not have', () => {
    const short: Score = { ...score, bars: [[60, 64]], repeats: 1 }
    expect(noteSequence(short).map((note) => note.midi)).toEqual([60, 64, 64])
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
