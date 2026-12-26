/**
 * Reminders (use cases R1 to R7 validated by Timmy on 2026-12-26): an exercise
 * marked « À revoir » comes back the next day, then later and later as long as
 * it is passed. Passed four times on time, it is learned and never comes back.
 */

/** Days before the exercise comes back, by number of times it was passed on time. */
export const REMINDER_DAYS = [1, 3, 7, 21] as const

/** A day of the visitor's own calendar, `YYYY-MM-DD`: days compare as texts. */
export type Day = string

export interface Reminder {
  /** Times the exercise was passed on time since it was last « À revoir ». */
  readonly passes: number
  /** Day it comes back; null once it is learned. */
  readonly dueOn: Day | null
}

export function dayOf(date: Date): Day {
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** The day that comes `days` later; at noon, so a change of hour never skips one. */
export function daysAfter(day: Day, days: number): Day {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  return dayOf(new Date(year, month - 1, date + days, 12))
}

function reminderAfter(passes: number, today: Day): Reminder {
  const days = REMINDER_DAYS[passes]
  return { passes, dueOn: days === undefined ? null : daysAfter(today, days) }
}

/** « À revoir »: back to the first line. */
export function restartReminder(today: Day): Reminder {
  return reminderAfter(0, today)
}

/** « Réussi »: one line further, unless it was done again before its day. */
export function passReminder(reminder: Reminder, today: Day): Reminder {
  return isDue(reminder, today) ? reminderAfter(reminder.passes + 1, today) : reminder
}

export function isDue(reminder: Reminder, today: Day): boolean {
  return reminder.dueOn !== null && reminder.dueOn <= today
}
