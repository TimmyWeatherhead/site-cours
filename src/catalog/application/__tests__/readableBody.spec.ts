import { describe, expect, it } from 'vitest'
import type { CatalogDocument, CourseSummaryDocument } from '../contentDocuments.ts'
import { linkedCourses, readableBody, withReadableBody } from '../readableBody.ts'

const course = (id: string, title: string): CourseSummaryDocument => ({
  id,
  title,
  summary: `Résumé de ${title}.`,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-28T10:00:00.000Z',
  name: 'Cours',
  description: 'Cours de révision.',
  author: null,
  licence: null,
  levels: [],
  grades: [{ id: 'bac-2', name: 'BAC+2' }],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: 'Programmation.',
      chapters: [
        {
          id: 'web',
          name: 'Web',
          description: null,
          courses: [
            course('informatique/web/html', 'HTML & CSS'),
            { ...course('informatique/web/http', 'HTTP'), grade: 'bac-2' },
            course('informatique/web/js', 'JavaScript'),
          ],
        },
      ],
    },
  ],
}

const page = {
  kind: 'course',
  file: 'cours/informatique/web/html.html',
  subjectId: 'informatique',
  courseId: 'informatique/web/html',
} as const

const text = {
  toc: [
    { number: '1', anchor: 'balises', text: 'Balises', depth: 1 },
    { number: '1.1', anchor: 'titres', text: 'Titres', depth: 2 },
  ],
  sections: [
    { anchor: null, heading: null, text: 'Avant de lire.', code: '' },
    { anchor: 'balises', heading: 'Balises', text: '', code: '' },
    { anchor: 'titres', heading: 'Titres', text: 'Un <h1> par page.', code: 'secret()' },
  ],
  linkedCourses: ['informatique/web/http', 'informatique/web/absent'],
}

describe('readableBody', () => {
  it('writes the title, the headings and the text of a course', () => {
    const body = readableBody(page, catalog, '/site-cours/', text)

    expect(body).toContain('<h1>HTML &amp; CSS</h1>')
    expect(body).toContain('<h2>Balises</h2>\n<h3>Titres</h3>\n<p>Un &lt;h1&gt; par page.</p>')
    expect(body).not.toContain('secret()')
  })

  it('links a course to its subject, the courses it cites and its chapter', () => {
    const body = readableBody(page, catalog, '/site-cours/', text)
    const [, related = '', neighbours = ''] = body.split(/<h2>(?:Cours liés|Dans le même chapitre)/)

    expect(body).toContain('<a href="/site-cours/matiere/informatique">Informatique</a>')
    expect(related).toContain('<a href="/site-cours/cours/informatique/web/http">HTTP</a>')
    expect(neighbours).toContain('JavaScript</a>')
    expect(neighbours).not.toContain('HTTP</a>')
    expect(body).not.toContain('absent')
  })

  it('lists every course of a subject under its chapter', () => {
    const subject = { kind: 'subject', file: 'x.html', subjectId: 'informatique' } as const
    const body = readableBody(subject, catalog, '/')

    expect(body).toContain('<h2>Web</h2>')
    expect(body.match(/<a href="\/cours\//g)).toHaveLength(3)
  })

  it('lists the courses of a school year only', () => {
    const grade = { kind: 'grade', file: 'x.html', gradeId: 'bac-2' } as const
    const body = readableBody(grade, catalog, '/')

    expect(body).toContain('<h1>Cours de BAC+2</h1>')
    expect(body.match(/<a /g)).toHaveLength(1)
    expect(body).toContain('HTTP</a>')
  })

  it('lists the paths of each subject that has some', () => {
    const [subject] = catalog.subjects
    const paths = {
      id: 'parcours',
      name: 'Parcours',
      description: null,
      courses: [course('informatique/parcours/progression', 'Progression')],
    }
    const withPaths = { ...catalog, subjects: [{ ...subject!, chapters: [paths] }] }
    const page = { kind: 'paths', file: 'parcours.html' } as const

    expect(readableBody(page, withPaths, '/')).toContain('Progression</a>')
    expect(readableBody(page, catalog, '/')).not.toContain('<a ')
  })

  it('says what a page made outside the catalog is about', () => {
    const map = { kind: 'project-map', file: 'projet-industriel.html' } as const
    const metadata = {
      title: 'Projet',
      shareTitle: 'Projet industriel',
      description: 'Les documents.',
      path: 'projet-industriel',
      type: 'website',
      indexed: true,
    } as const

    expect(readableBody(map, catalog, '/', undefined, metadata)).toBe(
      '<main class="readable-text"><h1>Projet industriel</h1>\n<p>Les documents.</p></main>',
    )
  })

  it('lists the subjects on the home page', () => {
    expect(readableBody({ kind: 'home', file: 'index.html' }, catalog, '/')).toContain(
      '<a href="/matiere/informatique">Informatique</a>',
    )
  })

  it('leaves the pages kept out of search engines empty', () => {
    expect(readableBody({ kind: 'search', file: 'recherche.html' }, catalog, '/')).toBe('')
  })
})

describe('linkedCourses', () => {
  it('names each linked course once, without its anchor', () => {
    const html =
      '<a href="/cours/a/b/c#x">1</a><a href="/cours/a/b/c">2</a><a href="https://e.fr/cours/z">3</a>'

    expect(linkedCourses(html)).toEqual(['a/b/c'])
  })
})

describe('withReadableBody', () => {
  it('fills the element the application mounts on', () => {
    expect(withReadableBody('<div id="app"></div>', '<main>$&</main>')).toBe(
      '<div id="app"><main>$&</main></div>',
    )
  })

  it('refuses a page without that element', () => {
    expect(() => withReadableBody('<p></p>', '<main></main>')).toThrow('ne contient pas')
  })
})
