import { describe, expect, it } from 'vitest'
import type { CatalogDocument, CourseSummaryDocument } from '../contentDocuments.ts'
import { staticPages } from '../staticPages.ts'

const course = (id: string): CourseSummaryDocument => ({
  id,
  title: id,
  summary: null,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-03T10:00:00.000Z',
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
      chapters: [
        {
          id: 'python',
          name: 'Python',
          description: null,
          courses: [course('informatique/python/poo'), course('informatique/python/tests')],
        },
        { id: 'uml', name: 'UML', description: null, courses: [course('informatique/uml/uml2')] },
      ],
    },
    { id: 'physique', name: 'Physique', description: null, chapters: [] },
  ],
}

describe('staticPages', () => {
  it('gives one page per course, named after its address', () => {
    const files = staticPages(catalog)
      .filter((page) => page.kind === 'course')
      .map((page) => page.file)

    expect(files).toEqual([
      'cours/informatique/python/poo.html',
      'cours/informatique/python/tests.html',
      'cours/informatique/uml/uml2.html',
    ])
  })

  it('gives one page per subject, even without a course', () => {
    const files = staticPages(catalog)
      .filter((page) => page.kind === 'subject')
      .map((page) => page.file)

    expect(files).toEqual(['matiere/informatique.html', 'matiere/physique.html'])
  })

  it('gives the search page, opened by a shared search address', () => {
    expect(staticPages(catalog)).toContainEqual({ kind: 'search', file: 'recherche.html' })
  })

  it('says which course or subject each page shows', () => {
    const pages = staticPages(catalog)

    expect(pages).toContainEqual({
      kind: 'course',
      file: 'cours/informatique/uml/uml2.html',
      subjectId: 'informatique',
      courseId: 'informatique/uml/uml2',
    })
    expect(pages).toContainEqual({
      kind: 'subject',
      file: 'matiere/physique.html',
      subjectId: 'physique',
    })
  })

  it('gives the home page and the page shown for an unknown address', () => {
    const pages = staticPages(catalog)

    expect(pages).toContainEqual({ kind: 'home', file: 'index.html' })
    expect(pages).toContainEqual({ kind: 'not-found', file: '404.html' })
  })

  it('gives one page per school year that has courses', () => {
    const graded = {
      ...catalog,
      grades: [
        { id: 'terminale', name: 'Terminale' },
        { id: 'bac-1', name: 'BAC+1' },
      ],
      subjects: catalog.subjects.map((subject) => ({
        ...subject,
        chapters: subject.chapters.map((chapter) => ({
          ...chapter,
          courses: chapter.courses.map((course) => ({ ...course, grade: 'bac-1' })),
        })),
      })),
    }
    expect(staticPages(graded).filter((page) => page.kind === 'grade')).toEqual([
      { kind: 'grade', file: 'classe/bac-1.html', gradeId: 'bac-1' },
    ])
  })

  it('gives no « Métiers » page when the admin switched it off', () => {
    const kinds = (careers: boolean) => staticPages(catalog, { careers }).map((page) => page.kind)
    expect(kinds(true)).toContain('careers')
    expect(kinds(false)).toEqual(kinds(true).filter((kind) => kind !== 'careers'))
  })

  it('gives only the pages of the site itself for an empty catalog', () => {
    expect(staticPages({ ...catalog, subjects: [] })).toEqual([
      { kind: 'home', file: 'index.html' },
      { kind: 'paths', file: 'parcours.html' },
      { kind: 'careers', file: 'metiers.html' },
      { kind: 'project-map', file: 'projet-industriel.html' },
      { kind: 'search', file: 'recherche.html' },
      { kind: 'review', file: 'reviser.html' },
      { kind: 'training', file: 's-entrainer.html' },
      { kind: 'legal', file: 'mentions-legales.html' },
      { kind: 'not-found', file: '404.html' },
    ])
  })
})
