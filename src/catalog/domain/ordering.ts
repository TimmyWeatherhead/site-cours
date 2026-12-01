/**
 * Sort rule shared by subjects, chapters and courses:
 * 1. items with an `order` first, by ascending order;
 * 2. then by display name, in French alphabetical order (accents and case
 *    ignored, numbers compared by value: "Chapitre 2" before "Chapitre 10");
 * 3. then by id, so that the result never depends on the order of the files
 *    on disk.
 */
export interface Orderable {
  readonly id: string
  readonly name: string
  readonly order?: number
}

// French is the interface language; this moves to a parameter with multilingual support.
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

export function compareByOrderThenName(a: Orderable, b: Orderable): number {
  return (
    compareOptionalOrder(a.order, b.order) ||
    collator.compare(a.name, b.name) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

function compareOptionalOrder(a: number | undefined, b: number | undefined): number {
  if (a === undefined) return b === undefined ? 0 : 1
  if (b === undefined) return -1
  return a - b
}
