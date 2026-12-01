/**
 * Adapter: reads the content of the site over HTTP, from the `content/`
 * folder next to the site (`<base URL>content/catalog.json`).
 *
 * The catalog is loaded once and kept; after a failure the next call tries
 * again. A missing file or an HTTP error is thrown with its URL and status.
 */
import {
  CATALOG_FILE,
  CONTENT_FOLDER,
  type CatalogDocument,
  type CourseDocument,
} from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'

export type FetchJson = (url: string) => Promise<Response>

/**
 * @param baseUrl base URL of the site, ending with `/` (`import.meta.env.BASE_URL`).
 * @param fetchJson `fetch`, replaced in tests.
 */
export function createHttpContentRepository(
  baseUrl: string,
  fetchJson: FetchJson = (url) => fetch(url),
): ContentRepository {
  const contentUrl = `${baseUrl}${CONTENT_FOLDER}/`
  let catalog: Promise<CatalogDocument> | undefined

  const load = async <T>(path: string): Promise<T> => {
    const url = contentUrl + path
    const response = await fetchJson(url)
    if (!response.ok) throw new Error(`${url} : ${response.status} ${response.statusText}`)
    return (await response.json()) as T
  }

  return {
    loadCatalog() {
      catalog ??= load<CatalogDocument>(CATALOG_FILE).catch((error: unknown) => {
        catalog = undefined
        throw error
      })
      return catalog
    },
    loadCourse: (contentPath) => load<CourseDocument>(contentPath),
  }
}
