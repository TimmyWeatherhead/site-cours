/**
 * What the visitor said of the exercises they did: « Réussi » or « À revoir »,
 * with the date, and the reminder that follows. An exercise keeps its last
 * mark only.
 */
import {
  dayOf,
  isDue,
  passReminder,
  restartReminder,
  type Day,
  type Reminder,
} from './reminders.ts'

export type Mark = 'passed' | 'again'

export interface ExerciseMark {
  readonly mark: Mark
  /** ISO 8601 date of the mark. */
  readonly markedAt: string
  /** None for an exercise that was never « À revoir ». */
  readonly reminder?: Reminder
}

/** Marks by exercise id (`<course id>#<anchor>`). */
export type ExerciseMarks = Readonly<Record<string, ExerciseMark>>

export const NO_MARKS: ExerciseMarks = {}

/** The reminder of a mark; « À revoir » given before the reminders existed has one too (R7). */
export function reminderOf(marks: ExerciseMarks, exerciseId: string): Reminder | undefined {
  const kept = marks[exerciseId]
  if (kept === undefined) return undefined
  if (kept.reminder) return kept.reminder
  return kept.mark === 'again' ? restartReminder(dayOf(new Date(kept.markedAt))) : undefined
}

export function markExercise(
  marks: ExerciseMarks,
  exerciseId: string,
  mark: Mark,
  now: Date,
): ExerciseMarks {
  const today = dayOf(now)
  const before = reminderOf(marks, exerciseId)
  const reminder = mark === 'again' ? restartReminder(today) : before && passReminder(before, today)
  return {
    ...marks,
    [exerciseId]: { mark, markedAt: now.toISOString(), ...(reminder && { reminder }) },
  }
}

/** « Ne plus me le rappeler »: the exercise is as if it had never been marked. */
export function forgetExercise(marks: ExerciseMarks, exerciseId: string): ExerciseMarks {
  return Object.fromEntries(Object.entries(marks).filter(([id]) => id !== exerciseId))
}

/** Ids of the exercises to do again, the oldest mark first. */
export function exercisesToRevise(marks: ExerciseMarks): readonly string[] {
  return Object.entries(marks)
    .filter(([, { mark }]) => mark === 'again')
    .sort(([, a], [, b]) => a.markedAt.localeCompare(b.markedAt))
    .map(([id]) => id)
}

export interface PlannedReminder {
  readonly exerciseId: string
  readonly dueOn: Day
}

/** The reminders to come and those that wait, the most overdue first. */
export function plannedReminders(marks: ExerciseMarks): readonly PlannedReminder[] {
  return Object.keys(marks)
    .flatMap((exerciseId) => {
      const dueOn = reminderOf(marks, exerciseId)?.dueOn
      return dueOn ? [{ exerciseId, dueOn }] : []
    })
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn))
}

/** Ids of the exercises to do today, the most overdue first. */
export function dueExercises(marks: ExerciseMarks, today: Day): readonly string[] {
  return plannedReminders(marks)
    .filter(({ dueOn }) => isDue({ passes: 0, dueOn }, today))
    .map(({ exerciseId }) => exerciseId)
}
