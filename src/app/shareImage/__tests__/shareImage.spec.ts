import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import { coursesImageHtml, projectImageHtml } from '../shareImage.ts'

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
    subject('informatique', 'Maths & <info>', 3),
    subject('vide', 'Vide', 0),
  ],
} as CatalogDocument

const site = {
  name: 'Ada Lovelace',
  font: 'data:font/woff2;base64,AA==',
  colours: '[data-subject] { --tint: grey }',
}

describe('coursesImageHtml', () => {
  const html = coursesImageHtml(catalog, site)

  it('counts the courses and draws a cell per subject, the largest first', () => {
    expect(html).toContain('<h1>4 cours, rangés pour être retrouvés')
    const cells = [...html.matchAll(/data-subject="([^"]+)"/g)].map((match) => match[1])
    expect(cells).toEqual(['informatique', 'physique'])
  })

  it('carries the logo, the name of the site, its font and its colours', () => {
    expect(html).toContain('<svg')
    expect(html).toContain('Ada <b>Lovelace</b>')
    expect(html).toContain(site.font)
    expect(html).toContain(site.colours)
  })

  it('escapes the names written in the courses', () => {
    expect(html).toContain('Maths &amp; &lt;info&gt;')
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
