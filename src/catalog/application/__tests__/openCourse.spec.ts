import { describe, expect, it } from 'vitest'
import type { CatalogDocument, CourseDocument } from '../contentDocuments.ts'
import { openCourse } from '../openCourse.ts'
import type { ContentRepository } from '../ports/contentRepository.ts'

const poo = {
  id: 'informatique/python/poo',
  title: 'Programmation objet',
  summary: 'Classes et objets',
  tags: ['python'],
  level: null,
  series: null,
  contentPath: 'courses/informatique/python/poo.json',
}

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [{ id: 'python', name: 'Python', description: null, courses: [poo] }],
    },
  ],
}

const document: CourseDocument = {
  schemaVersion: 1,
  id: 'informatique/python/poo',
  toc: [{ number: '1', anchor: 'les-classes', text: 'Les classes', depth: 1 }],
  html: '<h2 id="les-classes">Les classes</h2>',
}

const subject = () => catalog.subjects[0]!
const chapter = () => subject().chapters[0]!

function fakeRepository(
  overrides: { catalog?: CatalogDocument; course?: CourseDocument } = {},
): ContentRepository & { loadedPaths: string[] } {
  const loadedPaths: string[] = []
  return {
    loadedPaths,
    loadCatalog: () => Promise.resolve(overrides.catalog ?? catalog),
    loadCourse: (contentPath) => {
      loadedPaths.push(contentPath)
      return Promise.resolve(overrides.course ?? document)
    },
  }
}

describe('openCourse', () => {
  it('finds the course in the catalog, then loads its content from its contentPath', async () => {
    const repository = fakeRepository()

    expect(await openCourse(repository, 'informatique/python/poo')).toEqual({
      status: 'found',
      subject: { id: 'informatique', name: 'Informatique' },
      chapter: { id: 'python', name: 'Python' },
      summary: poo,
      document,
      neighbours: { previous: null, next: null, others: [] },
      level: null,
      versions: [],
    })
    expect(repository.loadedPaths).toEqual(['courses/informatique/python/poo.json'])
  })

  it('names the levels of the course from the level scale of the catalog', async () => {
    const leveled = { ...poo, level: { min: 'debutant', max: 'avance' } }
    const repository = fakeRepository({
      catalog: {
        ...catalog,
        levels: [
          { id: 'debutant', label: 'Débutant' },
          { id: 'avance', label: 'Avancé' },
        ],
        subjects: [{ ...subject(), chapters: [{ ...chapter(), courses: [leveled] }] }],
      },
    })

    const result = await openCourse(repository, 'informatique/python/poo')
    expect(result.status === 'found' && result.level).toEqual({ from: 'Débutant', to: 'Avancé' })
  })

  it('keeps the id of a level missing from the scale, rather than hiding it', async () => {
    const leveled = { ...poo, level: { min: 'expert', max: 'expert' } }
    const repository = fakeRepository({
      catalog: {
        ...catalog,
        subjects: [{ ...subject(), chapters: [{ ...chapter(), courses: [leveled] }] }],
      },
    })

    const result = await openCourse(repository, 'informatique/python/poo')
    expect(result.status === 'found' && result.level).toEqual({ from: 'expert', to: 'expert' })
  })

  it('offers the versions of the course, each with its level names', async () => {
    const debutant = { ...poo, series: 'poo', level: { min: 'debutant', max: 'debutant' } }
    const avance = {
      ...poo,
      id: 'informatique/python/poo-avance',
      title: 'Programmation objet avancée',
      series: 'poo',
      level: { min: 'avance', max: 'avance' },
      contentPath: 'courses/informatique/python/poo-avance.json',
    }
    const repository = fakeRepository({
      catalog: {
        ...catalog,
        levels: [
          { id: 'debutant', label: 'Débutant' },
          { id: 'avance', label: 'Avancé' },
        ],
        subjects: [{ ...subject(), chapters: [{ ...chapter(), courses: [debutant, avance] }] }],
      },
    })

    const result = await openCourse(repository, 'informatique/python/poo')
    expect(result.status === 'found' && result.versions).toEqual([
      { course: debutant, level: { from: 'Débutant', to: 'Débutant' } },
      { course: avance, level: { from: 'Avancé', to: 'Avancé' } },
    ])
  })

  it('answers not-found for an id missing from the catalog, without loading anything', async () => {
    const repository = fakeRepository()

    expect(await openCourse(repository, 'informatique/python/absent')).toEqual({
      status: 'not-found',
    })
    expect(repository.loadedPaths).toEqual([])
  })

  it('answers unsupported-format when the catalog has another schema version', async () => {
    const repository = fakeRepository({ catalog: { ...catalog, schemaVersion: 2 } })

    expect(await openCourse(repository, 'informatique/python/poo')).toEqual({
      status: 'unsupported-format',
    })
    expect(repository.loadedPaths).toEqual([])
  })

  it('answers unsupported-format when the course file has another schema version', async () => {
    const repository = fakeRepository({ course: { ...document, schemaVersion: 2 } })

    expect(await openCourse(repository, 'informatique/python/poo')).toEqual({
      status: 'unsupported-format',
    })
  })

  it('lets a loading failure through, for the page to show an error', async () => {
    const repository: ContentRepository = {
      loadCatalog: () => Promise.reject(new Error('réseau')),
      loadCourse: () => Promise.resolve(document),
    }

    await expect(openCourse(repository, 'informatique/python/poo')).rejects.toThrow('réseau')
  })
})
