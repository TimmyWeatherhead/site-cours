/**
 * Port: where the site reads the search index written by the build
 * (search-index.json). A loading failure is thrown.
 */
import type { SearchIndexDocument } from '../contentDocuments.ts'

export interface SearchIndexSource {
  loadSearchIndex(): Promise<SearchIndexDocument>
}
