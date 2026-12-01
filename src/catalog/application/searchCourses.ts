/**
 * Visitor use case: search the courses by keywords (V04).
 *
 * The search index is loaded at the first search only, then kept. Each of
 * its sections is searched with the title and tags of its course (from the
 * catalog). The result gives one entry per course, at its best section, in
 * the order of the engine's score, with a short excerpt around the first
 * matched word, or the start of the section when none is found in it.
 */
import { CONTENT_SCHEMA_VERSION, type CourseSummaryDocument } from './contentDocuments.ts'
import type { Place } from './openCourse.ts'
import type { ContentRepository } from './ports/contentRepository.ts'
import type { SearchIndexSource } from './ports/searchIndexSource.ts'
import type { CreateTextSearch, SearchableSection, TextSearch } from './ports/textSearch.ts'

export interface CourseFound {
  readonly course: CourseSummaryDocument
  readonly subject: Place
  readonly chapter: Place
  /** Section where the words were found; anchor null before the first heading. */
  readonly section: { readonly anchor: string | null; readonly heading: string | null }
  readonly excerpt: string
}

export type SearchCoursesResult =
  | { readonly status: 'found'; readonly results: readonly CourseFound[] }
  | { readonly status: 'unsupported-format' }

/** Characters of text kept before and after the matched word in an excerpt. */
const EXCERPT_CONTEXT = 60
const ELLIPSIS = '…'

interface Searchable {
  readonly engine: TextSearch
  readonly sections: ReadonlyMap<string, SearchableSection>
  readonly places: ReadonlyMap<string, Omit<CourseFound, 'section' | 'excerpt'>>
}

export function createCourseSearch(dependencies: {
  repository: ContentRepository
  source: SearchIndexSource
  createTextSearch: CreateTextSearch
}): (query: string) => Promise<SearchCoursesResult> {
  let searchable: Promise<Searchable | 'unsupported-format'> | undefined

  const prepare = async (): Promise<Searchable | 'unsupported-format'> => {
    const [catalog, index] = await Promise.all([
      dependencies.repository.loadCatalog(),
      dependencies.source.loadSearchIndex(),
    ])
    if (
      catalog.schemaVersion !== CONTENT_SCHEMA_VERSION ||
      index.schemaVersion !== CONTENT_SCHEMA_VERSION
    ) {
      return 'unsupported-format'
    }
    const places = new Map<string, Omit<CourseFound, 'section' | 'excerpt'>>()
    for (const subject of catalog.subjects) {
      for (const chapter of subject.chapters) {
        for (const course of chapter.courses) {
          places.set(course.id, {
            course,
            subject: { id: subject.id, name: subject.name },
            chapter: { id: chapter.id, name: chapter.name },
          })
        }
      }
    }
    const sections = index.courses.flatMap(({ id, sections: texts }) => {
      const course = places.get(id)?.course
      if (course === undefined) return []
      return texts.map((section) => ({
        id: `${id}#${section.anchor ?? ''}`,
        courseId: id,
        anchor: section.anchor,
        title: course.title,
        tags: course.tags,
        heading: section.heading,
        text: section.text,
      }))
    })
    return {
      engine: dependencies.createTextSearch(sections),
      sections: new Map(sections.map((section) => [section.id, section])),
      places,
    }
  }

  return async (query) => {
    if (query.trim() === '') return { status: 'found', results: [] }
    searchable ??= prepare().catch((error: unknown) => {
      searchable = undefined
      throw error
    })
    const ready = await searchable
    if (ready === 'unsupported-format') return { status: 'unsupported-format' }

    const results: CourseFound[] = []
    const seen = new Set<string>()
    for (const hit of ready.engine.search(query)) {
      const section = ready.sections.get(hit.id)
      const place = section && ready.places.get(section.courseId)
      if (section === undefined || place === undefined || seen.has(section.courseId)) continue
      seen.add(section.courseId)
      results.push({
        ...place,
        section: { anchor: section.anchor, heading: section.heading },
        excerpt: excerptOf(section.text, hit.terms),
      })
    }
    return { status: 'found', results }
  }
}

/** Lower case, without accents, same length as the text (one letter per letter). */
function fold(text: string): string {
  return Array.from(
    text,
    (letter) =>
      letter
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .charAt(0) || letter,
  ).join('')
}

function excerptOf(text: string, terms: readonly string[]): string {
  const folded = fold(text)
  const positions = terms.map((term) => folded.indexOf(term)).filter((at) => at >= 0)
  const at = positions.length > 0 ? Math.min(...positions) : 0
  const start = Math.max(0, at - EXCERPT_CONTEXT)
  const end = Math.min(text.length, at + EXCERPT_CONTEXT * 2)
  return (
    (start > 0 ? ELLIPSIS : '') +
    text.slice(start, end).trim() +
    (end < text.length ? ELLIPSIS : '')
  )
}
