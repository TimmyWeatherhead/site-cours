/**
 * The four entries always in sight on the course site (use case N5): at the
 * bottom of the screen on a phone, in the header on a computer. Every page
 * that is not one of the three others belongs to « Cours », except those about
 * the site itself.
 */
import {
  LEGAL_ROUTE,
  PROJECT_MAP_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  TRAINING_ROUTE,
} from '../../catalog/application/contentPaths.ts'

export type MainEntryId = 'courses' | 'training' | 'review' | 'search'

export interface MainEntry {
  readonly id: MainEntryId
  readonly route: string
  readonly label: string
}

export const MAIN_ENTRIES: readonly MainEntry[] = [
  { id: 'courses', route: '/', label: 'Cours' },
  { id: 'training', route: TRAINING_ROUTE, label: "S'entraîner" },
  { id: 'review', route: REVIEW_ROUTE, label: 'Réviser' },
  { id: 'search', route: SEARCH_ROUTE, label: 'Chercher' },
]

/** The entry a page belongs to, none for the legal notice and « Projet industriel », which has its own. */
export function mainEntryOfPath(path: string): MainEntryId | undefined {
  if (path === LEGAL_ROUTE || path === PROJECT_MAP_ROUTE) return undefined
  return MAIN_ENTRIES.find((entry) => entry.route === path)?.id ?? 'courses'
}
