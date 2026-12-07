/**
 * A score of the maintenance page: the beginning of a public domain work,
 * read from the LilyPond source of the Mutopia Project (scores.json). Each
 * note is [step, MIDI number, length in steps]; a step lasts `stepSeconds`.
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
  readonly stepsPerBar: number
  /** Length of the excerpt, in steps (rests at the end included). */
  readonly steps: number
  readonly notes: readonly (readonly [number, number, number])[]
}

/** Where a score was read: its Mutopia page, its typesetter and the licence of the engraving. */
export interface ScoreSource {
  readonly url: string
  readonly typesetter: string
  readonly license: string
}

export interface SourcedScore extends Score {
  readonly source: ScoreSource
}

export interface Note {
  readonly midi: number
  /** Index of the bar the note belongs to. */
  readonly bar: number
  /** Seconds from the start of the score. */
  readonly start: number
  /** Seconds the note is held. */
  readonly length: number
}

export function noteSequence(score: Score): Note[] {
  return score.notes.map(([step, midi, length]) => ({
    midi,
    bar: Math.floor(step / score.stepsPerBar),
    start: step * score.stepSeconds,
    length: length * score.stepSeconds,
  }))
}

/** Length of the excerpt, in seconds. */
export function scoreLength(score: Score): number {
  return score.steps * score.stepSeconds
}

/** Frequency of a note in equal temperament. */
export function frequency(midi: number, tuning: Tuning): number {
  return tuning.referenceHz * 2 ** ((midi - tuning.referenceMidi) / tuning.notesPerOctave)
}
