import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../contentDocuments.ts'
import { renderStructuredData, structuredData } from '../structuredData.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-03T10:00:00.000Z',
  name: 'Cours',
  description: 'Cours de révision.',
  author: 'Ada Lovelace',
  licence: 'CC BY-SA 4.0',
  levels: [
    { id: 'debutant', label: 'Débutant' },
    { id: 'expert', label: 'Expert' },
  ],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: 'Programmation.',
      chapters: [
        {
          id: 'uml',
          name: 'UML',
          description: null,
          courses: [
            {
              id: 'informatique/uml/uml2',
              title: 'UML 2 par la pratique',
              summary: 'Les 14 diagrammes UML.',
              tags: ['uml', 'modelisation'],
              level: { min: 'debutant', max: 'expert' },
              series: null,
              contentPath: 'courses/informatique/uml/uml2.json',
            },
            {
              id: 'informatique/uml/bref',
              title: 'UML en bref',
              summary: null,
              tags: [],
              level: null,
              series: null,
              contentPath: 'courses/informatique/uml/bref.json',
            },
          ],
        },
      ],
    },
  ],
}

const site = { name: 'Cours', url: 'https://ada.github.io/site-cours/', language: 'fr' }
const author = { '@type': 'Person', name: 'Ada Lovelace' }
const home = { '@type': 'ListItem', position: 1, name: 'Cours', item: site.url }

const coursePage = (courseId: string) =>
  ({
    kind: 'course',
    file: `cours/${courseId}.html`,
    subjectId: 'informatique',
    courseId,
  }) as const

describe('structuredData', () => {
  it('gives the breadcrumb of the courses of a school year', () => {
    const graded = { ...catalog, grades: [{ id: 'bac-1', name: 'BAC+1' }] }
    const page = { kind: 'grade', file: 'classe/bac-1.html', gradeId: 'bac-1' } as const
    const [breadcrumb] = structuredData(page, graded, site)
    expect(breadcrumb).toMatchObject({ '@type': 'BreadcrumbList' })
    expect(JSON.stringify(breadcrumb)).toContain('Cours de BAC+1')
  })

  it('describes a course as a learning resource, with its place in the site', () => {
    expect(structuredData(coursePage('informatique/uml/uml2'), catalog, site)).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: 'UML 2 par la pratique',
        description: 'Les 14 diagrammes UML.',
        url: 'https://ada.github.io/site-cours/cours/informatique/uml/uml2',
        inLanguage: 'fr',
        educationalLevel: 'Débutant à Expert',
        keywords: 'uml, modelisation',
        author,
        license: { '@type': 'CreativeWork', name: 'CC BY-SA 4.0' },
        isPartOf: { '@type': 'WebSite', name: 'Cours', url: site.url },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          home,
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Informatique',
            item: 'https://ada.github.io/site-cours/matiere/informatique',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'UML',
            item: 'https://ada.github.io/site-cours/matiere/informatique#chapitre-uml',
          },
          { '@type': 'ListItem', position: 4, name: 'UML 2 par la pratique' },
        ],
      },
    ])
  })

  it('leaves out what a course does not say', () => {
    const [resource] = structuredData(coursePage('informatique/uml/bref'), catalog, site)

    expect(resource).not.toHaveProperty('description')
    expect(resource).not.toHaveProperty('educationalLevel')
    expect(resource).not.toHaveProperty('keywords')
  })

  it('leaves out the author and the licence the site does not give', () => {
    const anonymous = { ...catalog, author: null, licence: null }
    const [resource] = structuredData(coursePage('informatique/uml/uml2'), anonymous, site)

    expect(resource).not.toHaveProperty('author')
    expect(resource).not.toHaveProperty('license')
  })

  it('places a subject in the site', () => {
    const page = {
      kind: 'subject',
      file: 'matiere/informatique.html',
      subjectId: 'informatique',
    } as const

    expect(structuredData(page, catalog, site)).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [home, { '@type': 'ListItem', position: 2, name: 'Informatique' }],
      },
    ])
  })

  it('describes the site on the home page', () => {
    expect(structuredData({ kind: 'home', file: 'index.html' }, catalog, site)).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Cours',
        description: 'Cours de révision.',
        url: site.url,
        inLanguage: 'fr',
        author,
      },
    ])
  })

  it('gives nothing for the search page and the error page', () => {
    expect(structuredData({ kind: 'search', file: 'recherche.html' }, catalog, site)).toEqual([])
    expect(structuredData({ kind: 'review', file: 'reviser.html' }, catalog, site)).toEqual([])
    expect(structuredData({ kind: 'not-found', file: '404.html' }, catalog, site)).toEqual([])
  })
})

describe('renderStructuredData', () => {
  it('writes the data in one JSON-LD block', () => {
    expect(renderStructuredData([{ '@type': 'Thing', name: 'A' }])).toBe(
      '<script type="application/ld+json">[{"@type":"Thing","name":"A"}]</script>',
    )
  })

  it('writes nothing without data', () => {
    expect(renderStructuredData([])).toBe('')
  })

  it('cannot be closed early by a text of the courses', () => {
    const block = renderStructuredData([{ name: '</script><script>alert(1)</script>' }])

    expect(block.match(/<\/script>/g)).toHaveLength(1)
    expect(JSON.parse(block.replace(/^<script[^>]*>|<\/script>$/g, ''))).toEqual([
      { name: '</script><script>alert(1)</script>' },
    ])
  })
})
