/**
 * Adapter: the TextSearch port with MiniSearch, in the browser.
 * See ports/textSearch.ts for what the search does.
 */
import MiniSearch from 'minisearch'
import type {
  CreateTextSearch,
  SearchableSection,
  TextSearch,
} from '../../application/ports/textSearch.ts'

/** Weight of each field in the score. */
const BOOST = { title: 4, tags: 3, heading: 2, text: 1, code: 0.5 }
/** Share of a word's letters that may differ (0.2: one letter in five). */
const FUZZY = 0.2

/** Lower case, without accents: « Héritage » and « heritage » are the same word. */
function normalize(term: string): string {
  return term
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export const createMiniSearchTextSearch: CreateTextSearch = (
  sections: readonly SearchableSection[],
): TextSearch => {
  const engine = new MiniSearch<SearchableSection>({
    fields: ['title', 'tags', 'heading', 'text', 'code'],
    extractField: (section, field) => {
      const value = section[field as keyof SearchableSection]
      return Array.isArray(value) ? value.join(' ') : ((value as string | null) ?? '')
    },
    processTerm: normalize,
    searchOptions: { boost: BOOST, prefix: true, fuzzy: FUZZY, combineWith: 'AND' },
  })
  engine.addAll(sections)

  return {
    search(query) {
      if (query.trim() === '') return []
      return engine
        .search(query)
        .map((hit) => ({ id: String(hit.id), score: hit.score, terms: hit.terms }))
    },
  }
}
