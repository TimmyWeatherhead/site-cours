import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import { shareImageHtml, shareImageText } from '../shareImage.ts'

const subject = (name: string) => ({ id: name, name, description: null, chapters: [] })

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-03T10:00:00.000Z',
  name: 'Cours',
  description: 'Cours de révision.',
  author: 'Ada King Lovelace',
  licence: null,
  levels: [],
  subjects: [subject('Informatique'), subject('Mathématiques')],
}

describe('shareImageText', () => {
  it('names the site, its author and its subjects', () => {
    expect(shareImageText(catalog, 'Cours')).toEqual({
      title: 'Cours',
      author: { first: 'ADA KING', last: 'LOVELACE' },
      subtitle: 'Informatique · Mathématiques',
    })
  })

  it('gives the description of the site when the subjects would not fit', () => {
    const many = {
      ...catalog,
      subjects: Array.from({ length: 12 }, (_, i) => subject(`Matière ${i}`)),
    }

    expect(shareImageText(many, 'Cours').subtitle).toBe('Cours de révision.')
  })

  it('leaves out what the site does not give', () => {
    const bare = { ...catalog, author: null, description: null, subjects: [] }

    expect(shareImageText(bare, 'Cours')).toEqual({ title: 'Cours' })
  })

  it('keeps a single-word author whole', () => {
    expect(shareImageText({ ...catalog, author: 'Ada' }, 'Cours').author).toEqual({
      first: '',
      last: 'ADA',
    })
  })
})

describe('shareImageHtml', () => {
  const fonts = { text: 'data:font/woff2;base64,AA==' }

  it('draws the cube of the logo and writes the texts', () => {
    const html = shareImageHtml(shareImageText(catalog, 'Cours'), fonts)

    expect(html).toContain('<svg')
    expect(html).toContain('>Cours</h1>')
    expect(html).toContain('ADA KING')
    expect(html).toContain('LOVELACE')
    expect(html).toContain('Informatique · Mathématiques')
    expect(html).toContain(fonts.text)
  })

  it('escapes the texts of the courses', () => {
    const html = shareImageHtml({ title: '<b>A & B</b>' }, fonts)

    expect(html).toContain('&lt;b&gt;A &amp; B&lt;/b&gt;')
  })
})
