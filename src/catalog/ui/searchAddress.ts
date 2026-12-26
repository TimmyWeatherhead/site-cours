/**
 * The words and filters of a search live in the address of the search page,
 * so a search can be shared: `/recherche?q=…&matiere=…&chapitre=…&etiquette=…&niveau=…&classe=…`.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { SEARCH_ROUTE } from '../application/contentPaths.ts'
import type { SearchFilters } from '../application/searchCourses.ts'

const WORDS = 'q'
/** Name in the address of each filter. */
const FILTER_PARAMS: Readonly<Record<keyof SearchFilters, string>> = {
  subject: 'matiere',
  chapter: 'chapitre',
  tag: 'etiquette',
  level: 'niveau',
  grade: 'classe',
}
const FILTERS = Object.keys(FILTER_PARAMS) as (keyof SearchFilters)[]

export function searchAddress(words: string, filters: SearchFilters): RouteLocationRaw {
  const query: Record<string, string> = {}
  if (words.trim() !== '') query[WORDS] = words.trim()
  for (const filter of FILTERS) {
    const value = filters[filter]
    if (value) query[FILTER_PARAMS[filter]] = value
  }
  return { path: SEARCH_ROUTE, query }
}

export function searchFromAddress(query: LocationQuery): {
  query: string
  filters: SearchFilters
} {
  const filters: Partial<Record<keyof SearchFilters, string>> = {}
  for (const filter of FILTERS) {
    const value = single(query[FILTER_PARAMS[filter]])
    if (value !== '') filters[filter] = value
  }
  return { query: single(query[WORDS]), filters }
}

/** A parameter given once, or nothing when it is missing, empty or repeated. */
function single(value: LocationQuery[string] | undefined): string {
  return typeof value === 'string' ? value : ''
}
