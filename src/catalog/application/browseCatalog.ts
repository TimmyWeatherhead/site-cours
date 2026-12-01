/**
 * Visitor use case: see the subjects, chapters and courses of the site.
 * A catalog this version of the site cannot read gives `unsupported-format`.
 */
import { CONTENT_SCHEMA_VERSION, type CatalogDocument } from './contentDocuments.ts'
import type { ContentRepository } from './ports/contentRepository.ts'

export type BrowseCatalogResult =
  | { readonly status: 'found'; readonly catalog: CatalogDocument }
  | { readonly status: 'unsupported-format' }

export async function browseCatalog(repository: ContentRepository): Promise<BrowseCatalogResult> {
  const catalog = await repository.loadCatalog()
  return catalog.schemaVersion === CONTENT_SCHEMA_VERSION
    ? { status: 'found', catalog }
    : { status: 'unsupported-format' }
}
