import { describe, expect, it } from 'vitest'
import type { PageMetadata } from '../pageMetadata.ts'
import { renderSitemap } from '../sitemap.ts'

const page = (path: string, indexed = true): PageMetadata => ({
  title: path,
  shareTitle: path,
  path,
  type: 'website',
  indexed,
})

const siteUrl = 'https://ada.github.io/site-cours/'

describe('renderSitemap', () => {
  it('lists the address of every indexed page', () => {
    expect(
      renderSitemap(
        [page(''), page('cours/informatique/uml/uml2'), page('matiere/informatique')],
        siteUrl,
      ),
    ).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://ada.github.io/site-cours/</loc></url>',
        '  <url><loc>https://ada.github.io/site-cours/cours/informatique/uml/uml2</loc></url>',
        '  <url><loc>https://ada.github.io/site-cours/matiere/informatique</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    )
  })

  it('leaves out the pages kept out of search engines', () => {
    const sitemap = renderSitemap([page(''), page('recherche', false), page('404', false)], siteUrl)

    expect(sitemap).not.toContain('recherche')
    expect(sitemap).not.toContain('404')
  })

  it('dates the pages whose last change is known, and no other', () => {
    const sitemap = renderSitemap(
      [page(''), page('cours/a')],
      siteUrl,
      new Map([['cours/a', '2026-12-28T09:00:00+01:00']]),
    )

    expect(sitemap).toContain('/cours/a</loc><lastmod>2026-12-28T09:00:00+01:00</lastmod></url>')
    expect(sitemap.match(/<lastmod>/g)).toHaveLength(1)
  })

  it('escapes the characters XML reserves', () => {
    expect(renderSitemap([page('cours/a&b')], siteUrl)).toContain(
      '<loc>https://ada.github.io/site-cours/cours/a&amp;b</loc>',
    )
  })
})
