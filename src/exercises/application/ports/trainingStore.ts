/**
 * Port: what the visitor's own browser keeps of their training. The marks last
 * from one visit to the next; the session, as long as the tab is open, so it
 * goes on after reading a course.
 */
import type { ExerciseMarks } from '../../domain/exerciseMarks.ts'
import type { TrainingSession } from '../../domain/trainingSession.ts'

export interface TrainingStore {
  loadMarks(): ExerciseMarks
  saveMarks(marks: ExerciseMarks): void
  loadSession(): TrainingSession | undefined
  /** Undefined: the session is closed. */
  saveSession(session: TrainingSession | undefined): void
  /** Forgets the marks and the session. */
  forget(): void
}
