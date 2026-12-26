/**
 * Visitor use case: search the courses by keywords (V04).
 *
 * The search index is loaded at the first search only, then kept. Each of
 * its sections is searched with the title and tags of its course (from the
 * catalog). The result gives one entry per course, at its best section, in
 * the order of the engine's score, with a short excerpt around the first
 * matched word, or the start of the section when none is found in it. The
 * code of a section is searched but never shown in an excerpt.
 *
 * The courses asked by their reference (`Timmy-RDM-BAS-HMOD-001`, in full or
 * in part) come first, with their summary.
 *
 * Filters (V05) narrow the courses by subject, chapter, tag, level or school year. With
 * filters and no words, every course within them is listed in the order of
 * the catalog, with its summary, and the search index is not loaded.
 */
import {
  CONTENT_SCHEMA_VERSION,
  type CatalogDocument,
  type CourseSummaryDocument,
  type GradeDocument,
  type LevelDocument,
} from './contentDocuments.ts'
import { gradeChoices } from './gradeCourses.ts'
import { findByReference } from '../domain/courseReference.ts'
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

/** Filters of a search; each one left out lets every course through. */
export interface SearchFilters {
  readonly subject?: string
  /** `<subject>/<chapter>`, as a chapter is unique only within its subject. */
  readonly chapter?: string
  readonly tag?: string
  /** A course is kept when its level range holds this level. */
  readonly level?: string
  /** School year the course is written for. */
  readonly grade?: string
}

/** Choices offered for each filter, from the catalog. */
export interface SearchFilterOptions {
  readonly subjects: readonly Place[]
  readonly chapters: readonly (Place & { readonly subject: string })[]
  readonly tags: readonly string[]
  readonly levels: readonly LevelDocument[]
  /** The school years that have courses. */
  readonly grades: readonly GradeDocument[]
}

export function searchFilterOptions(catalog: CatalogDocument): SearchFilterOptions {
  const tags = new Set<string>()
  for (const subject of catalog.subjects) {
    for (const chapter of subject.chapters) {
      for (const course of chapter.courses) course.tags.forEach((tag) => tags.add(tag))
    }
  }
  return {
    subjects: catalog.subjects.map(({ id, name }) => ({ id, name })),
    chapters: catalog.subjects.flatMap((subject) =>
      subject.chapters.map((chapter) => ({
        id: `${subject.id}/${chapter.id}`,
        name: chapter.name,
        subject: subject.id,
      })),
    ),
    tags: [...tags].sort((a, b) => a.localeCompare(b, 'fr')),
    levels: catalog.levels,
    grades: gradeChoices(catalog).map(({ id, name }) => ({ id, name })),
  }
}

/** Characters of text kept before and after the matched word in an excerpt. */
const EXCERPT_CONTEXT = 60
const ELLIPSIS = '…'

type CoursePlace = Omit<CourseFound, 'section' | 'excerpt'>

interface Catalog {
  /** Every course, in the order of the catalog. */
  readonly places: ReadonlyMap<string, CoursePlace>
  readonly levels: readonly LevelDocument[]
}

interface Searchable {
  readonly engine: TextSearch
  readonly sections: ReadonlyMap<string, SearchableSection>
}

export function createCourseSearch(dependencies: {
  repository: ContentRepository
  source: SearchIndexSource
  createTextSearch: CreateTextSearch
}): (query: string, filters?: SearchFilters) => Promise<SearchCoursesResult> {
  let catalog: Promise<Catalog | 'unsupported-format'> | undefined
  let searchable: Promise<Searchable | 'unsupported-format'> | undefined

  const loadCatalog = async (): Promise<Catalog | 'unsupported-format'> => {
    const document = await dependencies.repository.loadCatalog()
    if (document.schemaVersion !== CONTENT_SCHEMA_VERSION) return 'unsupported-format'
    const places = new Map<string, CoursePlace>()
    for (const subject of document.subjects) {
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
    return { places, levels: document.levels }
  }

  const prepare = async (
    places: ReadonlyMap<string, CoursePlace>,
  ): Promise<Searchable | 'unsupported-format'> => {
    const index = await dependencies.source.loadSearchIndex()
    if (index.schemaVersion !== CONTENT_SCHEMA_VERSION) return 'unsupported-format'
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
        code: section.code,
      }))
    })
    return {
      engine: dependencies.createTextSearch(sections),
      sections: new Map(sections.map((section) => [section.id, section])),
    }
  }

  /** Keeps a promise once it succeeds; forgets it after a failure, to try again. */
  const retrying = <T>(promise: Promise<T>, forget: () => void): Promise<T> =>
    promise.catch((error: unknown) => {
      forget()
      throw error
    })

  return async (query, filters = {}) => {
    const words = query.trim()
    if (words === '' && !hasFilters(filters)) return { status: 'found', results: [] }
    catalog ??= retrying(loadCatalog(), () => (catalog = undefined))
    const ready = await catalog
    if (ready === 'unsupported-format') return { status: 'unsupported-format' }
    const within = (place: CoursePlace) => matches(place, filters, ready.levels)

    if (words === '') {
      return { status: 'found', results: [...ready.places.values()].filter(within).map(whole) }
    }

    searchable ??= retrying(prepare(ready.places), () => (searchable = undefined))
    const index = await searchable
    if (index === 'unsupported-format') return { status: 'unsupported-format' }

    const courses = [...ready.places.values()].map((place) => place.course)
    const referenced = findByReference(courses, words).flatMap(
      ({ id }) => ready.places.get(id) ?? [],
    )
    const results: CourseFound[] = referenced.filter(within).map(whole)
    const seen = new Set(referenced.map((place) => place.course.id))
    for (const hit of index.engine.search(words)) {
      const section = index.sections.get(hit.id)
      const place = section && ready.places.get(section.courseId)
      if (section === undefined || place === undefined || seen.has(section.courseId)) continue
      seen.add(section.courseId)
      if (!within(place)) continue
      results.push({
        ...place,
        section: { anchor: section.anchor, heading: section.heading },
        // A section of code only (a diagram, an example) is shown by the course summary.
        excerpt:
          section.text === '' ? (place.course.summary ?? '') : excerptOf(section.text, hit.terms),
      })
    }
    return { status: 'found', results }
  }
}

/** A course found as a whole, not at one of its sections: its summary stands for it. */
function whole(place: CoursePlace): CourseFound {
  return {
    ...place,
    section: { anchor: null, heading: null },
    excerpt: place.course.summary ?? '',
  }
}

function hasFilters(filters: SearchFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== '')
}

function matches(place: CoursePlace, filters: SearchFilters, levels: readonly LevelDocument[]) {
  const { subject, chapter, tag, level, grade } = filters
  if (subject && place.subject.id !== subject) return false
  if (chapter && `${place.subject.id}/${place.chapter.id}` !== chapter) return false
  if (tag && !place.course.tags.includes(tag)) return false
  if (grade && place.course.grade !== grade) return false
  if (level) {
    const range = place.course.level
    if (range === null) return false
    const rank = (id: string) => levels.findIndex((known) => known.id === id)
    const at = rank(level)
    if (at < 0 || at < rank(range.min) || at > rank(range.max)) return false
  }
  return true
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
