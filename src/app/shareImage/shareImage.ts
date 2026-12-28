/**
 * The images shown in the preview of a shared link (Open Graph `og:image`),
 * chosen by Timmy on 2026-12-28: the courses with the industrial
 * project for the site, and the phases of a project for « Projet industriel ». They follow the catalog and the map of a project;
 * tools/build-share-image.ts draws these pages in a browser at each publication.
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

const MARGIN = 40

/** The courses on the colours of a project, and « Projet industriel » on its black band. */
export function siteImageHtml(
  catalog: CatalogDocument,
  phaseCount: number,
  site: ShareImageSite,
): string {
  const total = catalog.subjects.reduce((sum, subject) => sum + countCourses(subject), 0)
  return page(
    site,
    `.courses { position: relative; height: 480px; padding: 44px 64px; overflow: hidden; color: var(--color-background);
  background: linear-gradient(110deg, var(--color-accent), var(--color-violet)); }
.courses > svg { position: absolute; top: 24px; right: 16px; width: 432px; height: 432px; stroke: var(--color-background); stroke-width: 1.9; }
.name { font-size: 50px; font-weight: 300; letter-spacing: -0.01em; line-height: 1.2; }
.name b { font-weight: 700; }
h1 { margin-top: 34px; font-size: 142px; font-weight: 780; letter-spacing: -0.055em; line-height: 0.98; }
.project { display: flex; align-items: center; gap: 40px; height: 150px; padding: 0 64px; }
.project p { font-size: 68px; font-weight: 720; letter-spacing: -0.035em; white-space: nowrap; }
.steps { flex: 1; }
.step { --point: 20px; height: 66px; }`,
    `<div class="courses">${cube()}<p class="name">${nameHtml(site.name)}</p>
<h1>${total} cours<br />gratuits</h1></div>
<div class="project"><p>+ Projet industriel</p>${stepsHtml(phaseCount)}</div>`,
  )
}

export function projectImageHtml(phaseCount: number, site: ShareImageSite): string {
  return page(
    site,
    `.band { height: 400px; padding: ${MARGIN}px; color: var(--color-background);
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet)); }
.brand svg { stroke: var(--color-background); }
h1 { margin: 52px 0 20px; font-size: 118px; font-weight: 750; letter-spacing: -0.04em; line-height: 1; }
.lead { font-size: 42px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.2; }
.steps { padding: 36px ${MARGIN}px 0; }
.step { --point: 24px; height: 158px; }`,
    `<div class="band">${brand(site.name)}
<h1>Projet industriel</h1>
<p class="lead">Qui écrit quoi, du besoin à la mise en service</p></div>
${stepsHtml(phaseCount)}`,
  )
}

/** A chevron per phase of a project, from blue to violet. */
function stepsHtml(phaseCount: number): string {
  const steps = Array.from({ length: phaseCount }, (_, index) => {
    const violet = Math.round((index / Math.max(1, phaseCount - 1)) * 100)
    return `<div class="step" style="background:color-mix(in srgb, var(--color-violet) ${violet}%, var(--color-accent))"></div>`
  })
  return `<div class="steps">${steps.join('')}</div>`
}

function page(site: ShareImageSite, styles: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="fr" data-theme="dark"><head><meta charset="UTF-8"><style>
@font-face { font-family: 'Inter Variable'; src: url(${site.font}) format('woff2'); font-weight: 100 900; }
${site.colours}
* { box-sizing: border-box; margin: 0; }
body { width: ${SHARE_IMAGE_SIZE.width}px; height: ${SHARE_IMAGE_SIZE.height}px; overflow: hidden; }
.brand { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 300; line-height: 1.2; }
.brand b { font-weight: 700; }
.brand svg { width: 52px; height: 52px; }
.steps { display: flex; }
.step { flex: 1; margin-left: calc(7px - var(--point));
  clip-path: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%, var(--point) 50%); }
.step:first-child { margin-left: 0;
  clip-path: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%); }
${styles}
</style></head><body>
${body}
</body></html>
`
}

/** The cube of the logo and the name of the site, as in the header. */
function brand(siteName: string): string {
  return `<div class="brand">${cube()}<p>${nameHtml(siteName)}</p></div>`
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
