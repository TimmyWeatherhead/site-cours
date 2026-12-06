/**
 * A score of the maintenance page: bars of notes (MIDI numbers) played as
 * arpeggios, one note per step, in the order of the pattern (scores.json).
 */
export interface Tuning {
  readonly referenceMidi: number
  readonly referenceHz: number
  readonly notesPerOctave: number
}

export interface Score {
  readonly id: string
  readonly title: string
  readonly composer: string
  readonly stepSeconds: number
  readonly pattern: readonly number[]
  readonly repeats: number
  readonly bars: readonly (readonly number[])[]
}

export interface Note {
  readonly midi: number
  /** Index of the bar the note belongs to. */
  readonly bar: number
  /** Seconds from the start of the score. */
  readonly start: number
}

export function noteSequence(score: Score): Note[] {
  const notes: Note[] = []
  score.bars.forEach((bar, index) => {
    for (let round = 0; round < score.repeats; round++) {
      for (const step of score.pattern) {
        const midi = bar[step]
        if (midi === undefined) continue
        notes.push({ midi, bar: index, start: notes.length * score.stepSeconds })
      }
    }
  })
  return notes
}

/** Frequency of a note in equal temperament. */
export function frequency(midi: number, tuning: Tuning): number {
  return tuning.referenceHz * 2 ** ((midi - tuning.referenceMidi) / tuning.notesPerOctave)
}
