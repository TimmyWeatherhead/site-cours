/**
 * The images shown in the preview of a shared link (Open Graph `og:image`),
 * chosen by Timmy on 2026-12-28: the plan of the courses, as on the page
 * « Cours » and on Timmy's home page, and the phases of a project for
 * « Projet industriel ». They follow the catalog and the map of a project;
 * tools/build-share-image.ts draws these pages in a browser at each publication.
 */
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { countCourses } from '../../catalog/application/filterCatalog.ts'
import { SHARE_IMAGE_SIZE } from '../../catalog/application/pageMetadata.ts'
import { drawCoursePlan } from '../../catalog/domain/coursePlan.ts'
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
const GAP = 5
const PLAN = { width: SHARE_IMAGE_SIZE.width - 2 * MARGIN, height: 318 }
/** The names are written larger than on the site: the plan is drawn as for a smaller screen. */
const NAME_SCALE = 1.7

export function coursesImageHtml(catalog: CatalogDocument, site: ShareImageSite): string {
  const subjects = catalog.subjects.map((subject) => ({
    id: subject.id,
    name: subject.name,
    courseCount: countCourses(subject),
  }))
  const total = subjects.reduce((sum, subject) => sum + subject.courseCount, 0)
  const frame = { width: PLAN.width / NAME_SCALE, height: PLAN.height / NAME_SCALE }
  const percent = (share: number) => `${share * 100}%`
  const cells = drawCoursePlan(subjects, frame).map(
    ({ subject, left, top, width, height }) =>
      `<div class="cell" data-subject="${escapeHtml(subject.id)}" style="left:${percent(left)};top:${percent(top)};width:${percent(width)};height:${percent(height)}"><p>${escapeHtml(subject.name)}</p></div>`,
  )
  return page(
    site,
    `body { padding: ${MARGIN}px; }
.brand svg { stroke: var(--color-accent); }
h1 { margin: 26px 0 30px; font-size: 72px; font-weight: 750; letter-spacing: -0.03em; line-height: 1.05; }
.plan { position: relative; width: ${PLAN.width + GAP}px; height: ${PLAN.height}px; }
.cell { position: absolute; padding: 0 ${GAP}px ${GAP}px 0; container-type: size; }
.cell p { height: 100%; padding: 14px 16px; background: var(--tint); color: var(--color-background);
  font-size: min(28px, 11cqi); font-weight: 650; line-height: 1.15; }`,
    `${brand(site.name)}
<h1>${total} cours, rangés pour être retrouvés et&nbsp;+</h1>
<div class="plan">${cells.join('')}</div>`,
  )
}

export function projectImageHtml(phaseCount: number, site: ShareImageSite): string {
  const steps = Array.from({ length: phaseCount }, (_, index) => {
    const violet = Math.round((index / Math.max(1, phaseCount - 1)) * 100)
    return `<div class="step" style="background:color-mix(in srgb, var(--color-violet) ${violet}%, var(--color-accent))"></div>`
  })
  return page(
    site,
    `.band { height: 400px; padding: ${MARGIN}px; color: var(--color-background);
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet)); }
.brand svg { stroke: var(--color-background); }
h1 { margin: 52px 0 20px; font-size: 118px; font-weight: 750; letter-spacing: -0.04em; line-height: 1; }
.lead { font-size: 42px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.2; }
.steps { display: flex; padding: 36px ${MARGIN}px 0; }
.step { --point: 24px; flex: 1; height: 158px; margin-left: calc(7px - var(--point));
  clip-path: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%, var(--point) 50%); }
.step:first-child { margin-left: 0;
  clip-path: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%); }`,
    `<div class="band">${brand(site.name)}
<h1>Projet industriel</h1>
<p class="lead">Qui écrit quoi, du besoin à la mise en service</p></div>
<div class="steps">${steps.join('')}</div>`,
  )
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
${styles}
</style></head><body>
${body}
</body></html>
`
}

/** The cube of the logo and the name of the site, as in the header. */
function brand(siteName: string): string {
  const { first, last } = splitSiteName(siteName)
  const shapes = faviconShapes(0)
  const lines = [shapes.outline, shapes.equator, shapes.meridianLow]
  return (
    '<div class="brand"><svg viewBox="8 8 48 48" aria-hidden="true" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
    lines.map((line) => `<path d="${line}"/>`).join('') +
    `</svg><p>${first ? `${escapeHtml(first)} ` : ''}<b>${escapeHtml(last)}</b></p></div>`
  )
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
