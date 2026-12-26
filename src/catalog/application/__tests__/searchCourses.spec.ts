import { describe, expect, it } from 'vitest'
import type { CatalogDocument, SearchIndexDocument } from '../contentDocuments.ts'
import type { ContentRepository } from '../ports/contentRepository.ts'
import type { SearchIndexSource } from '../ports/searchIndexSource.ts'
import type { CreateTextSearch, SearchableSection } from '../ports/textSearch.ts'
import { createCourseSearch, searchFilterOptions } from '../searchCourses.ts'

const summary = (
  id: string,
  title: string,
  tags: string[] = [],
  level: { min: string; max: string } | null = null,
) => ({
  id,
  title,
  summary: `Résumé de ${title}`,
  tags,
  level,
  series: null,
  contentPath: `courses/${id}.json`,
})
const poo = {
  ...summary('informatique/python/poo', 'Programmation objet', ['python', 'poo'], {
    min: 'debutant',
    max: 'avance',
  }),
  reference: 'Timmy-INF-PYT-POOB-001',
}
const uml = summary('informatique/uml/uml2', 'UML 2', ['uml', 'poo'], {
  min: 'avance',
  max: 'expert',
})
const loi = summary('physique/mecanique/newton', 'Lois de Newton')

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [
    { id: 'debutant', label: 'Débutant' },
    { id: 'avance', label: 'Avancé' },
    { id: 'expert', label: 'Expert' },
  ],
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
    {
      id: 'physique',
      name: 'Physique',
      description: null,
      chapters: [{ id: 'mecanique', name: 'Mécanique', description: null, courses: [loi] }],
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
        { anchor: null, heading: null, text: 'Introduction.', code: '' },
        {
          anchor: 'heritage',
          heading: 'Héritage',
          text: longText,
          code: 'class Fille(Mere): pass',
        },
      ],
    },
    {
      id: uml.id,
      sections: [
        { anchor: 'classes', heading: 'Classes', text: 'Héritage UML.', code: '┌───┐ │ Classe │' },
      ],
    },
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
        tags: ['python', 'poo'],
        heading: null,
        text: 'Introduction.',
        code: '',
      },
      {
        id: 'informatique/python/poo#heritage',
        courseId: poo.id,
        anchor: 'heritage',
        title: 'Programmation objet',
        tags: ['python', 'poo'],
        heading: 'Héritage',
        text: longText,
        code: 'class Fille(Mere): pass',
      },
      {
        id: 'informatique/uml/uml2#classes',
        courseId: uml.id,
        anchor: 'classes',
        title: 'UML 2',
        tags: ['uml', 'poo'],
        heading: 'Classes',
        text: 'Héritage UML.',
        code: '┌───┐ │ Classe │',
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

  it('takes the excerpt from the text, never from the code', async () => {
    const { search } = setUp({
      classe: { ids: ['informatique/uml/uml2#classes'], terms: ['classe'] },
    })
    const result = await search('classe')
    expect(result.status === 'found' && result.results[0]?.excerpt).toBe('Héritage UML.')
  })

  it('takes the summary of the course as excerpt when the section has only code', async () => {
    const { search } = setUp(
      { compartiment: { ids: ['informatique/uml/uml2#schema'], terms: ['compartiment'] } },
      {
        courses: [
          {
            id: uml.id,
            sections: [
              { anchor: 'schema', heading: 'Schéma', text: '', code: '┌───┐ │ compartiment │' },
            ],
          },
        ],
      },
    )
    const result = await search('compartiment')
    expect(result.status === 'found' && result.results[0]?.excerpt).toBe('Résumé de UML 2')
  })

  it('starts the excerpt at the beginning of the section when no matched word is found in it', async () => {
    const { search } = setUp({
      herytage: { ids: ['informatique/python/poo#heritage'], terms: ['absent'] },
    })
    const result = await search('herytage')
    expect(result.status === 'found' && result.results[0]?.excerpt.startsWith('Avant.')).toBe(true)
  })

  it('puts the course asked by its reference first, as a whole, then the courses of the text', async () => {
    const { search } = setUp({
      'inf-pyt-poob': {
        ids: ['informatique/uml/uml2#classes', 'informatique/python/poo#heritage'],
        terms: [],
      },
    })
    const result = await search('inf-pyt-poob')
    if (result.status !== 'found') throw new Error(result.status)
    expect(result.results.map((found) => [found.course.id, found.section.anchor])).toEqual([
      [poo.id, null],
      [uml.id, 'classes'],
    ])
    expect(result.results[0]?.excerpt).toBe('Résumé de Programmation objet')
    expect(await search('inf-pyt-poob', { subject: 'physique' })).toEqual({
      status: 'found',
      results: [],
    })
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

  it('keeps the courses found within the filters chosen', async () => {
    const both = ['informatique/python/poo#heritage', 'informatique/uml/uml2#classes']
    const { search } = setUp({ heritage: { ids: both, terms: [] } })
    const courseIds = async (filters: Parameters<typeof search>[1]) => {
      const result = await search('heritage', filters)
      return result.status === 'found' ? result.results.map((found) => found.course.id) : []
    }

    expect(await courseIds({ chapter: 'informatique/uml' })).toEqual([uml.id])
    expect(await courseIds({ subject: 'informatique', tag: 'python' })).toEqual([poo.id])
    expect(await courseIds({ subject: 'physique' })).toEqual([])
  })

  it('keeps the courses whose level range holds the level chosen', async () => {
    const { search } = setUp({})
    const courseIds = async (level: string) => {
      const result = await search('', { level })
      return result.status === 'found' ? result.results.map((found) => found.course.id) : []
    }
    expect(await courseIds('debutant')).toEqual([poo.id])
    expect(await courseIds('avance')).toEqual([poo.id, uml.id])
    expect(await courseIds('expert')).toEqual([uml.id])
  })

  it('lists every course of the filters, with its summary, when no words are asked', async () => {
    const { search, loads } = setUp({})
    expect(await search('', { tag: 'poo' })).toEqual({
      status: 'found',
      results: [
        {
          course: poo,
          subject: { id: 'informatique', name: 'Informatique' },
          chapter: { id: 'python', name: 'Python' },
          section: { anchor: null, heading: null },
          excerpt: 'Résumé de Programmation objet',
        },
        {
          course: uml,
          subject: { id: 'informatique', name: 'Informatique' },
          chapter: { id: 'uml', name: 'UML' },
          section: { anchor: null, heading: null },
          excerpt: 'Résumé de UML 2',
        },
      ],
    })
    expect(loads).toEqual([])
  })
})

describe('searchFilterOptions', () => {
  it('offers the subjects, the chapters, the tags in alphabetical order and the levels', () => {
    expect(searchFilterOptions(catalog)).toEqual({
      subjects: [
        { id: 'informatique', name: 'Informatique' },
        { id: 'physique', name: 'Physique' },
      ],
      chapters: [
        { id: 'informatique/python', name: 'Python', subject: 'informatique' },
        { id: 'informatique/uml', name: 'UML', subject: 'informatique' },
        { id: 'physique/mecanique', name: 'Mécanique', subject: 'physique' },
      ],
      tags: ['poo', 'python', 'uml'],
      levels: [
        { id: 'debutant', label: 'Débutant' },
        { id: 'avance', label: 'Avancé' },
        { id: 'expert', label: 'Expert' },
      ],
      grades: [],
    })
  })

  it('offers the school years that have courses', () => {
    const [first, ...others] = catalog.subjects
    const graded: CatalogDocument = {
      ...catalog,
      grades: [
        { id: 'terminale', name: 'Terminale' },
        { id: 'bac-1', name: 'BAC+1' },
      ],
      subjects: [
        {
          ...first!,
          chapters: first!.chapters.map((chapter) => ({
            ...chapter,
            courses: chapter.courses.map((course) => ({ ...course, grade: 'bac-1' })),
          })),
        },
        ...others,
      ],
    }
    expect(searchFilterOptions(graded).grades).toEqual([{ id: 'bac-1', name: 'BAC+1' }])
  })
})
