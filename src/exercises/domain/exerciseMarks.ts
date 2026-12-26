/**
 * What the visitor said of the exercises they did: « Réussi » or « À revoir »,
 * with the date, which the reminders to come will need. An exercise keeps its
 * last mark only.
 */
export type Mark = 'passed' | 'again'

export interface ExerciseMark {
  readonly mark: Mark
  /** ISO 8601 date of the mark. */
  readonly markedAt: string
}

/** Marks by exercise id (`<course id>#<anchor>`). */
export type ExerciseMarks = Readonly<Record<string, ExerciseMark>>

export const NO_MARKS: ExerciseMarks = {}

export function markExercise(
  marks: ExerciseMarks,
  exerciseId: string,
  mark: Mark,
  now: Date,
): ExerciseMarks {
  return { ...marks, [exerciseId]: { mark, markedAt: now.toISOString() } }
}

/** Ids of the exercises to do again, the oldest mark first. */
export function exercisesToRevise(marks: ExerciseMarks): readonly string[] {
  return Object.entries(marks)
    .filter(([, { mark }]) => mark === 'again')
    .sort(([, a], [, b]) => a.markedAt.localeCompare(b.markedAt))
    .map(([id]) => id)
}
