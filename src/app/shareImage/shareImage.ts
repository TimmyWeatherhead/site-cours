/**
 * The image shown in the preview of a shared link (Open Graph `og:image`),
 * design C « centré » chosen by Timmy: the cube of the logo, the site's name
 * in the title gradient, the thread and the author's name of the header,
 * then the subjects. Everything comes from the catalog, so the image follows
 * the course directory; tools/build-share-image.ts draws this page in a
 * browser at each publication.
 *
 * Centred, it stays readable when an application crops the preview to a
 * square (WhatsApp, Slack).
 */
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { SHARE_IMAGE } from '../../catalog/application/pageMetadata.ts'
import { faviconShapes, LOGO_ACCENT, LOGO_VIOLET } from '../favicon/faviconMorph.ts'

export interface ShareImageText {
  readonly title: string
  /** In capitals, the last word apart: it is the one written bold. */
  readonly author?: { readonly first: string; readonly last: string }
  readonly subtitle?: string
}

/** Font files, as addresses the browser can load (data: addresses). */
export interface ShareImageFonts {
  readonly text: string
}

/** Longest line of subjects that fits under the name; else the description. */
const SUBTITLE_MAX_LENGTH = 64
const SUBJECT_SEPARATOR = ' · '

export function shareImageText(catalog: CatalogDocument, siteName: string): ShareImageText {
  const subjects = catalog.subjects.map((subject) => subject.name).join(SUBJECT_SEPARATOR)
  const subtitle =
    subjects !== '' && subjects.length <= SUBTITLE_MAX_LENGTH ? subjects : catalog.description
  return {
    title: siteName,
    ...(catalog.author === null ? {} : { author: splitAuthor(catalog.author) }),
    ...(subtitle ? { subtitle } : {}),
  }
}

export function shareImageHtml(text: ShareImageText, fonts: ShareImageFonts): string {
  const author =
    text.author === undefined
      ? ''
      : `<p class="author gradient"><span class="first">${escapeHtml(text.author.first)}</span> <span class="last">${escapeHtml(text.author.last)}</span></p>`
  const subtitle =
    text.subtitle === undefined ? '' : `<p class="subtitle">${escapeHtml(text.subtitle)}</p>`
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><style>
@font-face { font-family: Inter; src: url(${fonts.text}) format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: ${SHARE_IMAGE.width}px; height: ${SHARE_IMAGE.height}px; overflow: hidden; position: relative;
  background: #14161a; color: #e6e6e6; font-family: Inter, sans-serif; }
.background { position: absolute; inset: 0; background:
  radial-gradient(520px 380px at 12% 18%, #2b394c, transparent 70%),
  radial-gradient(560px 420px at 92% 88%, #342c3f, transparent 70%),
  linear-gradient(#262a31 1px, transparent 1px) 0 0 / 48px 48px,
  linear-gradient(90deg, #262a31 1px, transparent 1px) 0 0 / 48px 48px, #14161a; }
.background::after { content: ''; position: absolute; inset: 0;
  background: radial-gradient(closest-side, transparent 55%, #14161a 100%); }
.card { position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; padding: 0 80px; }
.gradient { background: linear-gradient(90deg, #e6e6e6 0%, #e6e6e6 30%, ${LOGO_ACCENT} 70%, ${LOGO_VIOLET});
  -webkit-background-clip: text; background-clip: text; color: transparent; }
svg { width: 170px; height: 170px; filter: drop-shadow(0 0 36px ${LOGO_VIOLET}55); }
h1 { font-size: 120px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; margin-top: 20px; }
.thread { width: 640px; height: 2px; margin: 24px 0 26px;
  background: linear-gradient(90deg, transparent, ${LOGO_ACCENT} 20%, ${LOGO_VIOLET} 80%, transparent); }
.author { font-size: 22px; letter-spacing: 0.32em; }
.author .first { font-weight: 300; } .author .last { font-weight: 700; }
.subtitle { font-size: 28px; color: #a8adb7; margin-top: 22px; }
</style></head><body><div class="background"></div><div class="card">
${cubeSvg()}
<h1 class="gradient">${escapeHtml(text.title)}</h1>
<div class="thread"></div>
${author}
${subtitle}
</div></body></html>
`
}

/** `Timmy Weatherhead` → `TIMMY` and `WEATHERHEAD`, as in the header. */
function splitAuthor(author: string): { first: string; last: string } {
  const words = author.trim().toLocaleUpperCase('fr').split(/\s+/)
  return { first: words.slice(0, -1).join(' '), last: words[words.length - 1] ?? '' }
}

/** The cube of the logo, without the tile of the tab icon. */
function cubeSvg(): string {
  const shapes = faviconShapes(0)
  return (
    '<svg viewBox="8 8 48 48" aria-hidden="true">' +
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="54" y2="54"><stop offset="0" stop-color="${LOGO_ACCENT}"/><stop offset="1" stop-color="${LOGO_VIOLET}"/></linearGradient></defs>` +
    '<g fill="none" stroke="url(#g)" stroke-linecap="round" stroke-linejoin="round">' +
    `<path d="${shapes.outline}" stroke-width="2.6"/>` +
    `<path d="${shapes.equator}" stroke-width="2"/>` +
    `<path d="${shapes.meridianLow}" stroke-width="2"/>` +
    '</g></svg>'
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
