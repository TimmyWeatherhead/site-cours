/**
 * `sitemap.xml`: the public address of every page search engines should
 * list (the home page, each course and each subject), so they find them all
 * without following links. Pages kept out (`noindex`: search, page not
 * found) are not listed. No `lastmod`: a course has no date of its own, and
 * the date of the build would claim every page changed at each publication.
 */
import type { PageMetadata } from './pageMetadata.ts'

export const SITEMAP_FILE = 'sitemap.xml'

export function renderSitemap(pages: readonly PageMetadata[], siteUrl: string): string {
  const urls = pages
    .filter((page) => page.indexed)
    .map((page) => `  <url><loc>${escapeXml(siteUrl + page.path)}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => XML_ESCAPES[character] ?? character)
}

const XML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}
