/**
 * Adapter: reads the content of the site over HTTP, from the `content/`
 * folder next to the site (`<base URL>content/catalog.json`).
 *
 * Also reads the search index (search-index.json) for the search page, and
 * the reading guide (reading.json) for the reading levels of the course page,
 * the career guide (careers.json) and the prompt library (prompts.json).
 * The catalog and the search index are loaded once and kept; after a failure the next call tries
 * again. A missing file or an HTTP error is thrown with its URL and status.
 *
 * The content files keep the same names from one publication to the next,
 * and GitHub Pages lets browsers keep them 10 minutes. Each request is
 * therefore sent with `cache: 'no-cache'`: the browser asks the server
 * whether the file changed (a small 304 answer when it did not), so a reload
 * shows the latest published courses.
 */
import {
  CATALOG_FILE,
  CONTENT_FOLDER,
  SEARCH_INDEX_FILE,
  type CatalogDocument,
  type CourseDocument,
  type SearchIndexDocument,
} from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import type { SearchIndexSource } from '../../application/ports/searchIndexSource.ts'
import {
  READING_GUIDE_FILE,
  type ReadingGuideDocument,
} from '../../../reading/application/readingGuide.ts'
import type { ReadingGuideSource } from '../../../reading/application/ports/readingGuideSource.ts'
import {
  CAREER_GUIDE_FILE,
  type CareerGuideDocument,
} from '../../../careers/application/careerGuide.ts'
import type { CareerGuideSource } from '../../../careers/application/ports/careerGuideSource.ts'
import {
  PROMPTS_DOCUMENT_FILE,
  type PromptsDocument,
} from '../../../prompts/application/promptsDocument.ts'
import type { PromptsSource } from '../../../prompts/application/ports/promptsSource.ts'

export type FetchJson = (url: string) => Promise<Response>

/**
 * @param baseUrl base URL of the site, ending with `/` (`import.meta.env.BASE_URL`).
 * @param fetchJson `fetch`, replaced in tests.
 */
export function createHttpContentRepository(
  baseUrl: string,
  fetchJson: FetchJson = (url) => fetch(url, { cache: 'no-cache' }),
): ContentRepository & SearchIndexSource & ReadingGuideSource & CareerGuideSource & PromptsSource {
  const contentUrl = `${baseUrl}${CONTENT_FOLDER}/`
  let catalog: Promise<CatalogDocument> | undefined
  let searchIndex: Promise<SearchIndexDocument> | undefined
  let readingGuide: Promise<ReadingGuideDocument> | undefined
  let careerGuide: Promise<CareerGuideDocument> | undefined
  let prompts: Promise<PromptsDocument> | undefined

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
    loadSearchIndex() {
      searchIndex ??= load<SearchIndexDocument>(SEARCH_INDEX_FILE).catch((error: unknown) => {
        searchIndex = undefined
        throw error
      })
      return searchIndex
    },
    loadReadingGuide() {
      readingGuide ??= load<ReadingGuideDocument>(READING_GUIDE_FILE).catch((error: unknown) => {
        readingGuide = undefined
        throw error
      })
      return readingGuide
    },
    loadCareerGuide() {
      careerGuide ??= load<CareerGuideDocument>(CAREER_GUIDE_FILE).catch((error: unknown) => {
        careerGuide = undefined
        throw error
      })
      return careerGuide
    },
    loadPrompts() {
      prompts ??= load<PromptsDocument>(PROMPTS_DOCUMENT_FILE).catch((error: unknown) => {
        prompts = undefined
        throw error
      })
      return prompts
    },
  }
}
