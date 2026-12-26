/**
 * A training session: a few exercises done one after the other, each marked
 * by the visitor or passed over, then a summary.
 */
import type { Mark } from './exerciseMarks.ts'

/** Exercises of a session, when there are enough of them. */
export const SESSION_SIZE = 5

export type Outcome = Mark | 'skipped'

export interface TrainingSession {
  readonly exerciseIds: readonly string[]
  /** One outcome per exercise already seen, in the order of the session. */
  readonly outcomes: readonly Outcome[]
  /** Course whose bases the session checks (basesTest.ts); none for an ordinary session. */
  readonly basesFor?: string
  /** What the visitor writes for the current exercise, to compare with the solution. */
  readonly draft?: string
}

/**
 * Draws the exercises of a session, without repeating one.
 * @param random a number from 0 (included) to 1 (excluded), replaced in tests.
 */
export function drawExercises(
  candidates: readonly string[],
  random: () => number,
  size: number = SESSION_SIZE,
): readonly string[] {
  const left = [...new Set(candidates)]
  const drawn: string[] = []
  while (drawn.length < size && left.length > 0) {
    drawn.push(...left.splice(Math.floor(random() * left.length), 1))
  }
  return drawn
}

export function startSession(exerciseIds: readonly string[], basesFor?: string): TrainingSession {
  return { exerciseIds, outcomes: [], ...(basesFor !== undefined && { basesFor }) }
}

/** The exercise to do now; undefined once the session is over. */
export function currentExercise(session: TrainingSession): string | undefined {
  return session.exerciseIds[session.outcomes.length]
}

/** The next exercise starts without what was written for this one. */
export function answerExercise(session: TrainingSession, outcome: Outcome): TrainingSession {
  if (currentExercise(session) === undefined) return session
  return { ...withoutDraft(session), outcomes: [...session.outcomes, outcome] }
}

export function writeDraft(session: TrainingSession, draft: string): TrainingSession {
  if (currentExercise(session) === undefined) return session
  return draft === '' ? withoutDraft(session) : { ...session, draft }
}

function withoutDraft({ draft: _draft, ...session }: TrainingSession): TrainingSession {
  return session
}

/** Ids of the exercises of the session that had this outcome. */
export function exercisesWith(session: TrainingSession, outcome: Outcome): readonly string[] {
  return session.exerciseIds.filter((_, index) => session.outcomes[index] === outcome)
}

/** The session without the exercises the courses no longer hold. */
export function keepPublished(
  session: TrainingSession,
  isPublished: (exerciseId: string) => boolean,
): TrainingSession {
  const kept = session.exerciseIds.map(isPublished)
  const sameExercise = kept[session.outcomes.length] === true
  return {
    ...(sameExercise ? session : withoutDraft(session)),
    exerciseIds: session.exerciseIds.filter((_, index) => kept[index]),
    outcomes: session.outcomes.filter((_, index) => kept[index]),
  }
}
