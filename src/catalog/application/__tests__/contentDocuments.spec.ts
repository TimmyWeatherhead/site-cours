import { describe, expect, it } from 'vitest'
import type { Catalog, CourseEntry } from '../../domain/catalog.ts'
import { createGradeScale } from '../../../reading/domain/grades.ts'
import { createLevelScale } from '../../domain/levels.ts'
import {
  CONTENT_SCHEMA_VERSION,
  courseContentPath,
  toCatalogDocument,
  toCourseDocument,
  toSearchIndexDocument,
} from '../contentDocuments.ts'

const { scale } = createLevelScale(['Débutant', 'Avancé'])
const [debutant, avance] = scale.levels
const poo: CourseEntry = {
  id: 'informatique/python/poo',
  path: 'informatique/python/poo.md',
  reference: 'Timmy-INF-PYT-POOB-001',
  title: 'La POO',
  tags: ['python', 'poo'],
  level: debutant && avance ? { from: debutant, to: avance } : undefined,
  summary: 'Classes.',
  series: 'poo',
  body: '# Intro',
  bodyFirstLine: 5,
}
const bare: CourseEntry = {
  id: 'informatique/python/bare',
  path: 'informatique/python/bare.md',
  title: 'Nu',
  tags: [],
  body: '',
  bodyFirstLine: 1,
}
const catalog: Catalog = {
  levels: scale.levels,
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      order: 1,
      chapters: [
        {
          id: 'python',
          name: 'Python',
          description: 'Le langage.',
          courses: [poo, bare],
          series: [{ id: 'poo', courseIds: ['informatique/python/poo'] }],
        },
      ],
    },
  ],
}

describe('toCatalogDocument', () => {
  it('writes the catalog without bodies, with null for what is absent', () => {
    const document = toCatalogDocument(catalog, '2026-12-01T10:00:00.000Z')
    expect(document).toEqual({
      schemaVersion: CONTENT_SCHEMA_VERSION,
      generatedAt: '2026-12-01T10:00:00.000Z',
      name: null,
      description: null,
      author: null,
      licence: null,
      levels: [
        { id: 'debutant', label: 'Débutant' },
        { id: 'avance', label: 'Avancé' },
      ],
      grades: [],
      subjects: [
        {
          id: 'informatique',
          name: 'Informatique',
          description: null,
          chapters: [
            {
              id: 'python',
              name: 'Python',
              description: 'Le langage.',
              courses: [
                {
                  id: 'informatique/python/poo',
                  reference: 'Timmy-INF-PYT-POOB-001',
                  title: 'La POO',
                  summary: 'Classes.',
                  tags: ['python', 'poo'],
                  level: { min: 'debutant', max: 'avance' },
                  grade: null,
                  series: 'poo',
                  contentPath: 'courses/informatique/python/poo.json',
                },
                {
                  id: 'informatique/python/bare',
                  reference: null,
                  title: 'Nu',
                  summary: null,
                  tags: [],
                  level: null,
                  grade: null,
                  series: null,
                  contentPath: 'courses/informatique/python/bare.json',
                },
              ],
            },
          ],
        },
      ],
    })
  })

  it('writes the school years, and the one of each course when it is one of them', () => {
    const [subject] = catalog.subjects
    const [chapter] = subject!.chapters
    const graded: Catalog = {
      ...catalog,
      subjects: [
        {
          ...subject!,
          chapters: [
            {
              ...chapter!,
              courses: [
                { ...poo, grade: 'bac+1' },
                { ...bare, grade: '3ème | Seconde' },
              ],
            },
          ],
        },
      ],
    }
    const { scale: years } = createGradeScale(['Terminale', 'BAC+1'])
    const document = toCatalogDocument(graded, '2026-12-26T10:00:00.000Z', {}, {}, years)
    expect(document.grades).toEqual([
      { id: 'terminale', name: 'Terminale' },
      { id: 'bac-1', name: 'BAC+1' },
    ])
    const courses = document.subjects[0]?.chapters[0]?.courses
    expect(courses?.map((course) => course.grade)).toEqual(['bac-1', null])
  })

  it('writes the author and the licence of the courses', () => {
    const document = toCatalogDocument(catalog, '2026-12-01T10:00:00.000Z', {
      author: 'Timmy Weatherhead',
      licence: 'CC BY-SA 4.0',
    })
    expect(document).toMatchObject({ author: 'Timmy Weatherhead', licence: 'CC BY-SA 4.0' })
  })

  it('writes the name and the description of the site', () => {
    const document = toCatalogDocument(
      catalog,
      '2026-12-01T10:00:00.000Z',
      {},
      { name: 'Cours', description: 'Cours de révision.' },
    )
    expect(document).toMatchObject({ name: 'Cours', description: 'Cours de révision.' })
  })

  it('survives a JSON round trip unchanged', () => {
    const document = toCatalogDocument(catalog, '2026-12-01T10:00:00.000Z')
    expect(JSON.parse(JSON.stringify(document))).toEqual(document)
  })
})

describe('toCourseDocument', () => {
  it('holds the rendered page of one course', () => {
    const toc = [{ number: '1', anchor: 'intro', text: 'Intro', depth: 1 }]
    const sections = [{ anchor: 'intro', heading: 'Intro', text: 'Les classes.', code: '' }]
    expect(
      toCourseDocument(
        poo,
        { html: '<h2 id="intro">Intro</h2>', toc, sections },
        '2026-12-01T08:23:37+01:00',
      ),
    ).toEqual({
      schemaVersion: CONTENT_SCHEMA_VERSION,
      id: 'informatique/python/poo',
      toc,
      html: '<h2 id="intro">Intro</h2>',
      readingMinutes: 1,
      updatedAt: '2026-12-01T08:23:37+01:00',
    })
  })

  it('has no date when the history of the file is unknown', () => {
    expect(toCourseDocument(poo, { html: '', toc: [], sections: [] }).updatedAt).toBeNull()
  })
})

describe('courseContentPath', () => {
  it('is relative to the content root, under courses/', () => {
    expect(courseContentPath('a/b/c')).toBe('courses/a/b/c.json')
  })
})

describe('toSearchIndexDocument', () => {
  it('holds the text of every section of the published courses, by course id', () => {
    const sections = [{ anchor: 'intro', heading: 'Intro', text: 'Les classes.', code: '' }]
    expect(toSearchIndexDocument([{ id: 'informatique/python/poo', sections }])).toEqual({
      schemaVersion: CONTENT_SCHEMA_VERSION,
      courses: [{ id: 'informatique/python/poo', sections }],
    })
  })
})
