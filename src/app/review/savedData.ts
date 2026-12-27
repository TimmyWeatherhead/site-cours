/**
 * What the site keeps for the visitor, and how much of it (use case N8, asked
 * by Timmy on 2026-12-27): shown on « Réviser », beside where it is kept.
 */
export interface SavedCounts {
  /** Courses started or read. */
  readonly courses: number
  /** Exercises with a mark, which the reminders follow. */
  readonly exercises: number
  readonly favorites: number
  /** Name of the school year chosen, if any. */
  readonly grade: string | undefined
}

export interface SavedLine {
  readonly label: string
  readonly value: string
}

const counted = (count: number, one: string, many: string) =>
  count === 0 ? 'rien pour le moment' : `${count} ${count > 1 ? many : one}`

export function savedDataLines({ courses, exercises, favorites, grade }: SavedCounts): SavedLine[] {
  return [
    { label: 'Progression', value: counted(courses, 'cours ouvert', 'cours ouverts') },
    {
      label: 'Notes et rappels',
      value: counted(exercises, 'exercice noté', 'exercices notés'),
    },
    { label: 'Favoris', value: counted(favorites, 'cours', 'cours') },
    { label: 'Classe', value: grade ?? 'toutes' },
  ]
}
