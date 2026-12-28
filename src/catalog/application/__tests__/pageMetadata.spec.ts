import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../contentDocuments.ts'
import {
  languageOf,
  pageMetadata,
  renderMetadata,
  SHARE_IMAGES,
  SEARCH_DESCRIPTION_LENGTH,
  searchDescription,
  siteNameOf,
  withMetadata,
} from '../pageMetadata.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-03T10:00:00.000Z',
  name: null,
  description: null,
  author: 'Ada Lovelace',
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: 'Programmation et modélisation.',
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
              tags: [],
              level: null,
              series: null,
              contentPath: 'courses/informatique/uml/uml2.json',
            },
          ],
        },
      ],
    },
    { id: 'physique', name: 'Physique', description: null, chapters: [] },
  ],
}

const site = { name: 'Cours', url: 'https://ada.github.io/site-cours/' }

describe('pageMetadata', () => {
  it('describes the courses of a school year', () => {
    const graded = { ...catalog, grades: [{ id: 'bac-1', name: 'BAC+1' }] }
    const page = { kind: 'grade', file: 'classe/bac-1.html', gradeId: 'bac-1' } as const
    expect(pageMetadata(page, graded, site.name)).toEqual({
      title: `Cours de BAC+1 · ${site.name}`,
      shareTitle: 'Cours de BAC+1',
      description: 'Tous les cours de BAC+1, rangés par matière.',
      path: 'classe/bac-1',
      type: 'website',
      indexed: true,
    })
  })

  it('describes a course by its title and summary', () => {
    const page = {
      kind: 'course',
      file: 'cours/informatique/uml/uml2.html',
      subjectId: 'informatique',
      courseId: 'informatique/uml/uml2',
    } as const

    expect(pageMetadata(page, catalog, site.name)).toEqual({
      title: 'UML 2 par la pratique · Cours',
      shareTitle: 'UML 2 par la pratique',
      description: 'Les 14 diagrammes UML.',
      path: 'cours/informatique/uml/uml2',
      type: 'article',
      indexed: true,
    })
  })

  it('describes a subject by its name and description', () => {
    const page = {
      kind: 'subject',
      file: 'matiere/informatique.html',
      subjectId: 'informatique',
    } as const

    expect(pageMetadata(page, catalog, site.name)).toEqual({
      title: 'Informatique · Cours',
      shareTitle: 'Informatique',
      description: 'Programmation et modélisation.',
      path: 'matiere/informatique',
      type: 'website',
      indexed: true,
    })
  })

  it('leaves out the description of a subject that has none', () => {
    const page = { kind: 'subject', file: 'matiere/physique.html', subjectId: 'physique' } as const

    expect(pageMetadata(page, catalog, site.name).description).toBeUndefined()
  })

  it('names the home page after the site', () => {
    expect(pageMetadata({ kind: 'home', file: 'index.html' }, catalog, site.name)).toEqual({
      title: 'Cours',
      shareTitle: 'Timmy Weatherhead\u00a0: des cours rangés pour être retrouvés',
      shareDescription:
        'Maths, physique, informatique, mécanique et gestion de projet, de la 3e à bac\u00a0+5. Gratuit et sans compte.',
      path: '',
      type: 'website',
      indexed: true,
    })
  })

  it('describes the home page by the description of the site', () => {
    const described = { ...catalog, description: 'Cours de révision.' }

    expect(pageMetadata({ kind: 'home', file: 'index.html' }, described, site.name)).toMatchObject({
      description: 'Cours de révision.',
    })
  })

  it('presents « Projet industriel » with its own words and its own image', () => {
    const page = { kind: 'project-map', file: 'projet-industriel.html' } as const
    const metadata = pageMetadata(page, catalog, site.name)
    expect(metadata).toMatchObject({
      title: 'Projet industriel · Cours',
      shareTitle: 'Projet industriel\u00a0: qui écrit quoi, étape par étape',
      image: 'project',
    })
    const tags = renderMetadata(metadata, site)
    expect(tags).toContain('https://ada.github.io/site-cours/partage-projet-industriel.png')
    expect(tags).toContain(SHARE_IMAGES.project.alt)
    expect(tags).not.toContain('partage.png')
  })

  it('shares the words written for the preview, and describes the page to search engines', () => {
    const home = pageMetadata(
      { kind: 'home', file: 'index.html' },
      { ...catalog, description: 'Cours de révision.' },
      site.name,
    )
    const tags = renderMetadata(home, site)
    expect(tags).toContain('<meta name="description" content="Cours de révision.">')
    expect(tags).toMatch(/og:description" content="Maths, physique/)
  })

  it('keeps the search page and the error page out of search engines', () => {
    const search = pageMetadata({ kind: 'search', file: 'recherche.html' }, catalog, site.name)
    const notFound = pageMetadata({ kind: 'not-found', file: '404.html' }, catalog, site.name)

    expect(search).toMatchObject({ title: 'Recherche · Cours', indexed: false })
    expect(notFound).toMatchObject({ title: 'Page introuvable · Cours', indexed: false })
  })

  it('titles the legal notice, kept out of search engines', () => {
    const legal = pageMetadata({ kind: 'legal', file: 'mentions-legales.html' }, catalog, site.name)
    expect(legal).toMatchObject({
      title: 'Mentions légales · Cours',
      path: 'mentions-legales',
      indexed: false,
    })
  })

  it('titles the « Réviser » page, kept out of search engines', () => {
    const paths = pageMetadata({ kind: 'paths', file: 'parcours.html' }, catalog, site.name)
    expect(paths).toMatchObject({ title: 'Parcours · Cours', path: 'parcours', indexed: true })
    const careers = pageMetadata({ kind: 'careers', file: 'metiers.html' }, catalog, site.name)
    expect(careers).toMatchObject({ title: 'Métiers · Cours', path: 'metiers', indexed: true })
    const review = pageMetadata({ kind: 'review', file: 'reviser.html' }, catalog, site.name)
    expect(review).toMatchObject({ title: 'Réviser · Cours', path: 'reviser', indexed: false })
  })

  it("describes « S'entraîner », listed by search engines", () => {
    const training = pageMetadata(
      { kind: 'training', file: 's-entrainer.html' },
      catalog,
      site.name,
    )
    expect(training).toMatchObject({
      title: "S'entraîner · Cours",
      path: 's-entrainer',
      indexed: true,
    })
    expect(training.description).toContain('exercices')
  })
})

describe('renderMetadata', () => {
  const course = {
    title: 'UML 2 par la pratique · Cours',
    shareTitle: 'UML 2 par la pratique',
    description: 'Les 14 diagrammes UML.',
    path: 'cours/informatique/uml/uml2',
    type: 'article',
    indexed: true,
  } as const

  it('writes the title, description, canonical address and Open Graph tags', () => {
    expect(renderMetadata(course, site)).toBe(
      [
        '<title>UML 2 par la pratique · Cours</title>',
        '<meta name="description" content="Les 14 diagrammes UML.">',
        '<meta name="robots" content="noai, noimageai">',
        '<meta name="tdm-reservation" content="1">',
        '<link rel="canonical" href="https://ada.github.io/site-cours/cours/informatique/uml/uml2">',
        '<meta property="og:type" content="article">',
        '<meta property="og:site_name" content="Cours">',
        '<meta property="og:title" content="UML 2 par la pratique">',
        '<meta property="og:description" content="Les 14 diagrammes UML.">',
        '<meta property="og:url" content="https://ada.github.io/site-cours/cours/informatique/uml/uml2">',
        '<meta property="og:image" content="https://ada.github.io/site-cours/partage.png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        `<meta property="og:image:alt" content="${SHARE_IMAGES.courses.alt}">`,
        '<meta name="twitter:card" content="summary_large_image">',
      ].join('\n    '),
    )
  })

  it('asks search engines not to index a page kept out', () => {
    const tags = renderMetadata({ ...course, indexed: false }, site)

    expect(tags).toContain('<meta name="robots" content="noindex, noai, noimageai">')
    expect(tags).not.toContain('canonical')
  })

  it('reserves every page from text and data mining, also without the address of the site', () => {
    for (const metadata of [course, { ...course, indexed: false }]) {
      const tags = renderMetadata(metadata, { name: 'Cours' })
      expect(tags).toContain('<meta name="tdm-reservation" content="1">')
      expect(tags.match(/name="robots"/g)).toHaveLength(1)
    }
  })

  it('writes no address without the address of the site', () => {
    const tags = renderMetadata(course, { name: 'Cours' })

    expect(tags).not.toContain('canonical')
    expect(tags).not.toContain('og:url')
    expect(tags).not.toContain('og:image')
    expect(tags).toContain('og:title')
  })

  it('escapes the text written from the courses', () => {
    const tags = renderMetadata(
      { ...course, title: 'A < B & "C"', shareTitle: 'A < B', description: undefined },
      site,
    )

    expect(tags).toContain('<title>A &lt; B &amp; &quot;C&quot;</title>')
    expect(tags).toContain('content="A &lt; B"')
    expect(tags).not.toContain('description')
  })
})

describe('withMetadata', () => {
  it('replaces the title of the page with the tags', () => {
    const page = '<head>\n    <title>Cours</title>\n  </head>'

    expect(withMetadata(page, '<title>UML</title>\n    <meta name="x">')).toBe(
      '<head>\n    <title>UML</title>\n    <meta name="x">\n  </head>',
    )
  })

  it('fails on a page without a title, rather than publishing it bare', () => {
    expect(() => withMetadata('<head></head>', '<title>UML</title>')).toThrow('<title>')
  })
})

describe('siteNameOf', () => {
  it('reads the name of the site from the title of the page', () => {
    expect(siteNameOf('<head>\n    <title> Cours </title>')).toBe('Cours')
    expect(siteNameOf('<head></head>')).toBeUndefined()
  })
})

describe('languageOf', () => {
  it('reads the language of the page', () => {
    expect(languageOf('<!DOCTYPE html>\n<html lang="fr" data-theme="dark">')).toBe('fr')
    expect(languageOf('<html>')).toBeUndefined()
  })
})

describe('searchDescription', () => {
  const sentence = `${'Une phrase de cours assez longue pour compter. '.repeat(2)}`.trim()

  it('leaves a short description as it is', () => {
    expect(searchDescription('Les 14 diagrammes UML.')).toBe('Les 14 diagrammes UML.')
  })

  it('keeps the first whole sentences that fit', () => {
    expect(searchDescription(`${sentence} ${'mot '.repeat(40)}fin.`)).toBe(sentence)
  })

  it('cuts between two words when no sentence ends in time', () => {
    const short = searchDescription('mesure '.repeat(40))

    expect(short.length).toBeLessThanOrEqual(SEARCH_DESCRIPTION_LENGTH + 1)
    expect(short).toMatch(/mesure…$/)
  })
})
