import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import { projectImageHtml, siteImageHtml } from '../shareImage.ts'

const subject = (id: string, name: string, count: number) => ({
  id,
  name,
  description: null,
  chapters: [
    {
      id: 'chapitre',
      name: 'Chapitre',
      description: null,
      courses: Array.from({ length: count }, (_, index) => ({
        id: `${id}/chapitre/${index}`,
        title: `Cours ${index}`,
        summary: null,
        tags: [],
        level: null,
        series: null,
        contentPath: '',
      })),
    },
  ],
})

const catalog = {
  schemaVersion: 1,
  generatedAt: '2026-12-28T10:00:00.000Z',
  name: 'Cours',
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [
    subject('physique', 'Physique', 1),
    subject('informatique', 'Informatique', 3),
    subject('vide', 'Vide', 0),
  ],
} as CatalogDocument

const site = {
  name: 'Ada Lovelace',
  font: 'data:font/woff2;base64,AA==',
  colours: '[data-subject] { --tint: grey }',
}

describe('siteImageHtml', () => {
  const html = siteImageHtml(catalog, 5, site)

  it('counts the courses of the catalog', () => {
    expect(html).toContain('<h1>4 cours<br />gratuits</h1>')
  })

  it('names « Projet industriel » on its band, with a chevron per phase', () => {
    expect(html).toContain('+ Projet industriel')
    expect(html.match(/class="step"/g)).toHaveLength(5)
  })

  it('carries the cube of the logo, the name of the site, its font and its colours', () => {
    expect(html).toContain('<svg')
    expect(html).toContain('Ada <b>Lovelace</b>')
    expect(html).toContain(site.font)
    expect(html).toContain(site.colours)
  })

  it('escapes the name of the site', () => {
    expect(siteImageHtml(catalog, 5, { ...site, name: 'A <i>' })).toContain('A <b>&lt;i&gt;</b>')
  })
})

describe('projectImageHtml', () => {
  it('draws a chevron per phase of the project, under its title', () => {
    const html = projectImageHtml(5, site)
    expect(html.match(/class="step"/g)).toHaveLength(5)
    expect(html).toContain('<h1>Projet industriel</h1>')
    expect(html).toContain('Qui écrit quoi, du besoin à la mise en service')
    expect(html).toContain('Ada <b>Lovelace</b>')
  })
})
