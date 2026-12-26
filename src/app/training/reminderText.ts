/** When an exercise comes back, in words. */
import { daysAfter, type Day, type Reminder } from '../../exercises/domain/reminders.ts'

const DAY_AND_MONTH = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })

export function dayInWords(day: Day, today: Day): string {
  if (day <= today) return "aujourd'hui"
  if (day === daysAfter(today, 1)) return 'demain'
  const date = DAY_AND_MONTH.format(new Date(`${day}T12:00:00`))
  return `le ${date.replace(/^1 /, '1er ')}`
}

export function comesBack(reminder: Reminder, today: Day): string {
  return reminder.dueOn === null
    ? 'Acquis : il ne revient plus'
    : `Revient ${dayInWords(reminder.dueOn, today)}`
}
