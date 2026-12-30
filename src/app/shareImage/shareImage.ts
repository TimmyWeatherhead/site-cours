/**
 * The image shown in the preview of a shared link (Open Graph `og:image`): the
 * number of courses on the colours of the site. It follows the catalog;
 * tools/build-share-image.ts draws this page in a browser at each publication.
 */
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { countCourses } from '../../catalog/application/filterCatalog.ts'
import { SHARE_IMAGE_SIZE } from '../../catalog/application/pageMetadata.ts'
import { faviconShapes } from '../favicon/faviconMorph.ts'
import { splitSiteName } from '../header/domain/siteName.ts'

export interface ShareImageSite {
  readonly name: string
  /** Font of the texts, as an address the browser can load (data: address). */
  readonly font: string
  /** The colours of the site and of its subjects (styles/base.css). */
  readonly colours: string
}

/** The courses on the colours of the site. */
export function siteImageHtml(catalog: CatalogDocument, site: ShareImageSite): string {
  const total = catalog.subjects.reduce((sum, subject) => sum + countCourses(subject), 0)
  return page(
    site,
    `.courses { position: relative; height: 630px; padding: 84px 64px; overflow: hidden; color: var(--color-background);
  background: linear-gradient(110deg, var(--color-accent), var(--color-violet)); }
.courses > svg { position: absolute; top: 75px; right: 24px; width: 480px; height: 480px; stroke: var(--color-background); stroke-width: 1.9; }
.name { font-size: 50px; font-weight: 300; letter-spacing: -0.01em; line-height: 1.2; }
.name b { font-weight: 700; }
h1 { margin-top: 34px; font-size: 142px; font-weight: 780; letter-spacing: -0.055em; line-height: 0.98; }`,
    `<div class="courses">${cube()}<p class="name">${nameHtml(site.name)}</p>
<h1>${total} cours<br />gratuits</h1></div>`,
  )
}

function page(site: ShareImageSite, styles: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark"><head><meta charset="UTF-8"><style>
@font-face { font-family: 'Inter Variable'; src: url(${site.font}) format('woff2'); font-weight: 100 900; }
${site.colours}
* { box-sizing: border-box; margin: 0; }
body { width: ${SHARE_IMAGE_SIZE.width}px; height: ${SHARE_IMAGE_SIZE.height}px; overflow: hidden; }
${styles}
</style></head><body>
${body}
</body></html>
`
}

function cube(): string {
  const { outline, equator, meridianLow } = faviconShapes(0)
  const lines = [outline, equator, meridianLow].map((line) => `<path d="${line}"/>`)
  return `<svg viewBox="8 8 48 48" aria-hidden="true" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${lines.join('')}</svg>`
}

function nameHtml(siteName: string): string {
  const { first, last } = splitSiteName(siteName)
  return `${first ? `${escapeHtml(first)} ` : ''}<b>${escapeHtml(last)}</b>`
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (character) => HTML_ESCAPES[character] ?? character)
}

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}
