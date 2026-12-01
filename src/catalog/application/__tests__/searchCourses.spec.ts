import { describe, expect, it } from 'vitest'
import type { CatalogDocument, SearchIndexDocument } from '../contentDocuments.ts'
import type { ContentRepository } from '../ports/contentRepository.ts'
import type { SearchIndexSource } from '../ports/searchIndexSource.ts'
import type { CreateTextSearch, SearchableSection } from '../ports/textSearch.ts'
import { createCourseSearch } from '../searchCourses.ts'

const summary = (id: string, title: string, tags: string[] = []) => ({
  id,
  title,
  summary: null,
  tags,
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})
const poo = summary('informatique/python/poo', 'Programmation objet', ['python'])
const uml = summary('informatique/uml/uml2', 'UML 2')

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  author: null,
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [
        { id: 'python', name: 'Python', description: null, courses: [poo] },
        { id: 'uml', name: 'UML', description: null, courses: [uml] },
      ],
    },
  ],
}

const longText = `${'Avant. '.repeat(30)}Une classe fille hérite de sa mère. ${'Après. '.repeat(30)}`
const index: SearchIndexDocument = {
  schemaVersion: 1,
  courses: [
    {
      id: poo.id,
      sections: [
        { anchor: null, heading: null, text: 'Introduction.' },
        { anchor: 'heritage', heading: 'Héritage', text: longText },
      ],
    },
    { id: uml.id, sections: [{ anchor: 'classes', heading: 'Classes', text: 'Héritage UML.' }] },
  ],
}

type Hits = Record<string, { ids: string[]; terms: string[] }>

/** Text search that answers the hits given for each query, and records what it indexed. */
function fakeTextSearch(hits: Hits) {
  const indexed: SearchableSection[][] = []
  const create: CreateTextSearch = (sections) => {
    indexed.push([...sections])
    return {
      search: (query) =>
        (hits[query]?.ids ?? []).map((id, rank) => ({
          id,
          score: 10 - rank,
          terms: hits[query]?.terms ?? [],
        })),
    }
  }
  return { create, indexed }
}

function setUp(hits: Hits, overrides: Partial<SearchIndexDocument> = {}) {
  const loads: string[] = []
  const repository: ContentRepository = {
    loadCatalog: () => Promise.resolve(catalog),
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const source: SearchIndexSource = {
    loadSearchIndex: () => {
      loads.push('index')
      return Promise.resolve({ ...index, ...overrides })
    },
  }
  const textSearch = fakeTextSearch(hits)
  const search = createCourseSearch({ repository, source, createTextSearch: textSearch.create })
  return { search, loads, indexed: textSearch.indexed }
}

describe('createCourseSearch', () => {
  it('indexes every section with the title and tags of its course', async () => {
    const { search, indexed } = setUp({})
    await search('x')
    expect(indexed[0]).toEqual([
      {
        id: 'informatique/python/poo#',
        courseId: poo.id,
        anchor: null,
        title: 'Programmation objet',
        tags: ['python'],
        heading: null,
        text: 'Introduction.',
      },
      {
        id: 'informatique/python/poo#heritage',
        courseId: poo.id,
        anchor: 'heritage',
        title: 'Programmation objet',
        tags: ['python'],
        heading: 'Héritage',
        text: longText,
      },
      {
        id: 'informatique/uml/uml2#classes',
        courseId: uml.id,
        anchor: 'classes',
        title: 'UML 2',
        tags: [],
        heading: 'Classes',
        text: 'Héritage UML.',
      },
    ])
  })

  it('gives one result per course, at its best section, with an excerpt around the word', async () => {
    const { search } = setUp({
      heritage: {
        ids: [
          'informatique/python/poo#heritage',
          'informatique/uml/uml2#classes',
          'informatique/python/poo#',
        ],
        // The words of the sections that matched, as the engine writes them.
        terms: ['herite', 'heritage'],
      },
    })

    const result = await search('heritage')
    expect(result.status).toBe('found')
    if (result.status !== 'found') return
    expect(result.results.map((found) => [found.course.id, found.section.anchor])).toEqual([
      [poo.id, 'heritage'],
      [uml.id, 'classes'],
    ])
    expect(result.results[0]).toMatchObject({
      subject: { id: 'informatique', name: 'Informatique' },
      chapter: { id: 'python', name: 'Python' },
      section: { anchor: 'heritage', heading: 'Héritage' },
    })
    const excerpt = result.results[0]?.excerpt ?? ''
    expect(excerpt).toContain('Une classe fille hérite de sa mère.')
    expect(excerpt.startsWith('…')).toBe(true)
    expect(excerpt.endsWith('…')).toBe(true)
    expect(excerpt.length).toBeLessThan(200)
    expect(result.results[1]?.excerpt).toBe('Héritage UML.')
  })

  it('starts the excerpt at the beginning of the section when no matched word is found in it', async () => {
    const { search } = setUp({
      herytage: { ids: ['informatique/python/poo#heritage'], terms: ['absent'] },
    })
    const result = await search('herytage')
    expect(result.status === 'found' && result.results[0]?.excerpt.startsWith('Avant.')).toBe(true)
  })

  it('answers nothing for an empty query, without loading the index', async () => {
    const { search, loads } = setUp({})
    expect(await search('  ')).toEqual({ status: 'found', results: [] })
    expect(loads).toEqual([])
  })

  it('loads the index once for every search', async () => {
    const { search, loads, indexed } = setUp({})
    await search('a')
    await search('b')
    expect(loads).toEqual(['index'])
    expect(indexed).toHaveLength(1)
  })

  it('answers unsupported-format for an index written in another format', async () => {
    const { search } = setUp({}, { schemaVersion: 2 })
    expect(await search('a')).toEqual({ status: 'unsupported-format' })
  })
})
