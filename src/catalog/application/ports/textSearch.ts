/**
 * Port: full-text search over the sections of the courses (V04). The
 * application says what is searched; the engine (infrastructure) says how:
 * accents and case ignored, words found from their first letters, small
 * typos forgiven, every word asked must match, the course title weighs
 * more than its tags, its tags more than the section heading, the heading
 * more than the text, the text more than the code.
 */
export interface SearchableSection {
  /** `<course id>#<anchor>`, unique among the sections. */
  readonly id: string
  readonly courseId: string
  readonly anchor: string | null
  readonly title: string
  readonly tags: readonly string[]
  readonly heading: string | null
  readonly text: string
  readonly code: string
}

export interface TextSearchHit {
  readonly id: string
  readonly score: number
  /** Words of the section that matched, lower case and without accents. */
  readonly terms: readonly string[]
}

export interface TextSearch {
  /** Hits, best first; none for a query without words. */
  search(query: string): TextSearchHit[]
}

export type CreateTextSearch = (sections: readonly SearchableSection[]) => TextSearch
