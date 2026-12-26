/**
 * The marks in `localStorage`, the session in `sessionStorage`. When the
 * browser refuses to keep them (private browsing, no room left), they last
 * until the page closes.
 */
import type { TrainingStore } from '../application/ports/trainingStore.ts'
import { NO_MARKS, type ExerciseMark, type ExerciseMarks } from '../domain/exerciseMarks.ts'
import { REMINDER_DAYS, type Reminder } from '../domain/reminders.ts'
import type { Outcome, TrainingSession } from '../domain/trainingSession.ts'

export const MARKS_KEY = 'site-cours.exercices'
export const SESSION_KEY = 'site-cours.seance'
const VERSION = 1
const OUTCOMES: readonly unknown[] = ['passed', 'again', 'skipped'] satisfies Outcome[]

type KeptStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Each storage is asked at each call: a browser that refuses it throws there. */
export function browserTrainingStore(
  lasting: () => KeptStorage,
  ofTheTab: () => KeptStorage,
): TrainingStore {
  const marks = keptValue(lasting, MARKS_KEY, parseMarks)
  const session = keptValue(ofTheTab, SESSION_KEY, parseSession)
  return {
    loadMarks: () => marks.load() ?? NO_MARKS,
    saveMarks: (next) => marks.save(next),
    loadSession: () => session.load(),
    saveSession: (next) => session.save(next),
    forget() {
      marks.save(undefined)
      session.save(undefined)
    },
  }
}

/** One value kept under its key, or in memory once the browser refused it. */
function keptValue<T extends object>(
  storage: () => KeptStorage,
  key: string,
  parse: (saved: Record<string, unknown>) => T | undefined,
) {
  let refused: { readonly value: T | undefined } | undefined
  return {
    load(): T | undefined {
      if (refused) return refused.value
      try {
        const saved = JSON.parse(storage().getItem(key) ?? 'null') as unknown
        return isRecord(saved) && saved.version === VERSION ? parse(saved) : undefined
      } catch {
        return undefined
      }
    },
    save(value: T | undefined): void {
      try {
        if (value === undefined) storage().removeItem(key)
        else storage().setItem(key, JSON.stringify({ version: VERSION, value }))
        refused = undefined
      } catch {
        refused = { value }
      }
    },
  }
}

function parseMarks({ value }: Record<string, unknown>): ExerciseMarks | undefined {
  if (!isRecord(value)) return undefined
  const marks: Record<string, ExerciseMark> = {}
  for (const [id, kept] of Object.entries(value)) {
    if (!isRecord(kept) || typeof kept.markedAt !== 'string') continue
    if (Number.isNaN(Date.parse(kept.markedAt))) continue
    if (kept.mark === 'passed' || kept.mark === 'again') {
      const reminder = parseReminder(kept.reminder)
      marks[id] = { mark: kept.mark, markedAt: kept.markedAt, ...(reminder && { reminder }) }
    }
  }
  return marks
}

function parseReminder(value: unknown): Reminder | undefined {
  if (!isRecord(value)) return undefined
  const { passes, dueOn } = value
  if (typeof passes !== 'number' || !Number.isInteger(passes)) return undefined
  if (passes < 0 || passes > REMINDER_DAYS.length) return undefined
  if (dueOn === null) return { passes, dueOn }
  if (typeof dueOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) return undefined
  return { passes, dueOn }
}

function parseSession({ value }: Record<string, unknown>): TrainingSession | undefined {
  if (!isRecord(value)) return undefined
  const { exerciseIds, outcomes, basesFor, draft } = value
  if (!Array.isArray(exerciseIds) || !Array.isArray(outcomes)) return undefined
  if (!exerciseIds.every((id) => typeof id === 'string')) return undefined
  if (!outcomes.every((outcome) => OUTCOMES.includes(outcome))) return undefined
  if (outcomes.length > exerciseIds.length) return undefined
  return {
    exerciseIds,
    outcomes: outcomes as Outcome[],
    ...(typeof basesFor === 'string' && { basesFor }),
    ...(typeof draft === 'string' && { draft }),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
