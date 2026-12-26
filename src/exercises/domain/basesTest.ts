/**
 * « Ai-je les bases ? » (use cases B1 to B6 validated by Timmy on 2026-12-26):
 * a few easy exercises from the courses to read before a course, then the
 * ones among these courses to read again. It advises, and never blocks.
 */
import { drawExercises, exercisesWith, type TrainingSession } from './trainingSession.ts'

export const SMALLEST_TEST = 3
export const LARGEST_TEST = 5

/** Up to this difficulty, exercises are equally easy. */
const EASY = 2
/** An exercise without difficulty comes after the hardest ones. */
const UNKNOWN_DIFFICULTY = 6
/** A new exercise comes before one already done, unless it is two levels harder. */
const ALREADY_DONE = 1.5

export interface BasesCandidate {
  readonly id: string
  readonly difficulty: number | null
}

/**
 * Draws a test: one exercise from each course to read before, then more from
 * the same courses when there are fewer than three.
 * @param byCourse the exercises of each course to read before, in their order.
 * @param random a number from 0 (included) to 1 (excluded), replaced in tests.
 * @param done exercises of the previous test, taken again only for want of others.
 */
export function drawBasesTest(
  byCourse: readonly (readonly BasesCandidate[])[],
  random: () => number,
  done: readonly string[] = [],
): readonly string[] {
  const courses = byCourse
    .filter((exercises) => exercises.length > 0)
    .slice(0, LARGEST_TEST)
    .map((exercises) => easiestFirst(exercises, random, new Set(done)))
  const size = Math.max(SMALLEST_TEST, courses.length)
  const longest = Math.max(0, ...courses.map((exercises) => exercises.length))
  const inTurn = Array.from({ length: longest }, (_, turn) =>
    courses.flatMap((exercises) => exercises[turn] ?? []),
  )
  return inTurn.flat().slice(0, size)
}

function easiestFirst(
  exercises: readonly BasesCandidate[],
  random: () => number,
  done: ReadonlySet<string>,
): readonly string[] {
  const effort = new Map(
    exercises.map(({ id, difficulty }) => [
      id,
      Math.max(EASY, difficulty ?? UNKNOWN_DIFFICULTY) + (done.has(id) ? ALREADY_DONE : 0),
    ]),
  )
  const shuffled = drawExercises([...effort.keys()], random, effort.size)
  return [...shuffled].sort((a, b) => (effort.get(a) ?? 0) - (effort.get(b) ?? 0))
}

export interface BasesResult {
  readonly verdict: 'ready' | 'read-again' | 'unchecked'
  /** Courses with an exercise « À revoir », each once. */
  readonly coursesToRead: readonly string[]
  /** Exercises passed over: neither known nor wrong. */
  readonly unchecked: readonly string[]
}

export function basesResult(
  session: TrainingSession,
  courseOf: (exerciseId: string) => string | undefined,
): BasesResult {
  const coursesToRead = [
    ...new Set(exercisesWith(session, 'again').flatMap((id) => courseOf(id) ?? [])),
  ]
  const unchecked = exercisesWith(session, 'skipped')
  const verdict =
    coursesToRead.length > 0 ? 'read-again' : unchecked.length > 0 ? 'unchecked' : 'ready'
  return { verdict, coursesToRead, unchecked }
}
