/**
 * `sitemap.xml`: the public address of every page search engines should
 * list (the home page, each course and each subject), so they find them all
 * without following links. Pages kept out (`noindex`: search, page not
 * found) are not listed. A course carries the date of the last commit of its
 * file (`lastmod`), so search engines know which ones to read again. A page
 * without a date of its own says none: the date of the build would claim that
 * every page changed at each publication.
 */
import type { PageMetadata } from './pageMetadata.ts'

export const SITEMAP_FILE = 'sitemap.xml'

/** `lastChanges`: ISO 8601 date of the last change of a page, by its path. */
export function renderSitemap(
  pages: readonly PageMetadata[],
  siteUrl: string,
  lastChanges: ReadonlyMap<string, string> = new Map(),
): string {
  const urls = pages
    .filter((page) => page.indexed)
    .map((page) => {
      const date = lastChanges.get(page.path)
      const lastmod = date === undefined ? '' : `<lastmod>${escapeXml(date)}</lastmod>`
      return `  <url><loc>${escapeXml(siteUrl + page.path)}</loc>${lastmod}</url>`
    })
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
