/**
 * What a printed course or its PDF says about itself (asked by Timmy on
 * 2026-12-04, choice « A + B »): a footer on every page (title on the left,
 * « Réalisé par … » in the middle (2026-12-05), author, licence and page
 * number on the right, the site address at the
 * top), and a box of credits at the end of the course.
 */

import { MAKER_CREDIT, MAKER_FONT } from '../maker/siteMaker.ts'

export interface PrintCredits {
  readonly title: string
  readonly author: string | null
  readonly licence: string | null
  /** Where the site lives, without the scheme: `timmyweatherhead.github.io/site-cours`. */
  readonly site: string
}

/** A text as a CSS string, quotes, backslashes and line breaks escaped. */
export function cssString(text: string): string {
  return `"${text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ')}"`
}

/** « Timmy Weatherhead · CC BY-SA 4.0 · page », as much as is known. */
function creditsLine({ author, licence }: PrintCredits): string {
  return [author, licence, 'page'].filter((part) => part).join(' · ')
}

const BOX = 'font-family: Inter, system-ui, sans-serif; font-size: 8pt; color: #555;'
const MAKER_BOX = `font-family: ${MAKER_FONT}; font-size: 6pt; color: #999; letter-spacing: 0.05em;`

/**
 * The margin boxes of the printed page. Chrome and Edge draw them; Firefox
 * and Safari ignore them, and the box of credits at the end still shows.
 */
export function pageMarginRules(credits: PrintCredits): string {
  return `@page {
  margin-bottom: 2.2cm;
  @bottom-left { content: ${cssString(credits.title)}; ${BOX} width: 40%; vertical-align: top; }
  @bottom-center { content: ${cssString(MAKER_CREDIT)}; ${MAKER_BOX} width: 24%; text-align: center; vertical-align: top; }
  @bottom-right { content: ${cssString(`${creditsLine(credits)} `)} counter(page) " / " counter(pages); ${BOX} width: 36%; text-align: right; vertical-align: top; }
  @top-right { content: ${cssString(credits.site)}; ${BOX} font-size: 7.5pt; color: #888; }
}`
}

const CREATIVE_COMMONS = /^cc[\s-]+(by(?:-(?:nc|sa|nd)){0,2})\s+\d\.\d$/i

/** What a licence lets the reader do, after « : » (so in lower case); null when unknown. */
export function licenceMeaning(licence: string): string | null {
  const name = licence.trim().replace(/\s+/g, ' ')
  if (/^cc0(?:\s+1\.0)?$/i.test(name))
    return 'vous pouvez copier, modifier et partager ce cours librement.'
  const match = CREATIVE_COMMONS.exec(name)
  if (!match) return null
  const terms = match[1]!.toLowerCase().split('-')
  const may = terms.includes('nd')
    ? 'vous pouvez copier et partager ce cours sans le modifier'
    : 'vous pouvez copier, modifier et partager ce cours'
  const conditions = ["en citant l'auteur"]
  if (terms.includes('nc')) conditions.push('sans usage commercial')
  if (terms.includes('sa')) conditions.push('en gardant la même licence')
  const last = conditions.pop()!
  return `${may} ${conditions.length ? `${conditions.join(', ')} et ${last}` : last}.`
}
