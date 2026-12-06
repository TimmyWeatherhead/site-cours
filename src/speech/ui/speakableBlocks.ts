/**
 * The pieces of a course read aloud, in the order of the page: headings,
 * paragraphs, items of lists, cells of tables, captions. Code, diagrams,
 * buttons and closed parts (a hidden demonstration) are not read; a formula
 * is read in words (domain/mathSpeech.ts). Each piece keeps its element, so
 * the page can show which one is heard.
 */
import { mathSpeech, type MathWords } from '../domain/mathSpeech.ts'

export interface SpeakableBlock {
  readonly element: HTMLElement
  readonly text: string
}

const READ = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, th, td, figcaption, blockquote'
/** Never read, nor anything inside. */
const SKIPPED =
  'pre, code.block, .code-block, .code-output, figure.diagram > :not(figcaption), button, [aria-hidden="true"], .katex-html, summary'
/** Inside a read element, but read on their own: not read twice. */
const NESTED = 'ul, ol, p, table, blockquote, dl'

export function speakableBlocks(article: HTMLElement, words: MathWords): SpeakableBlock[] {
  const blocks: SpeakableBlock[] = []
  for (const element of article.querySelectorAll<HTMLElement>(READ)) {
    if (element.closest(SKIPPED) || element.closest('details:not([open])')) continue
    // A quotation made of paragraphs is read paragraph by paragraph.
    if (element.localName === 'blockquote' && element.querySelector(READ)) continue
    const text = spokenText(element, words)
    if (text) blocks.push({ element, text })
  }
  return blocks
}

function spokenText(element: HTMLElement, words: MathWords): string {
  const copy = element.cloneNode(true) as HTMLElement
  for (const math of copy.querySelectorAll('.katex')) {
    const formula = math.querySelector('math')
    math.replaceWith(` ${formula ? mathSpeech(formula, words) : words.formula} `)
  }
  for (const nested of copy.querySelectorAll(`${NESTED}, ${SKIPPED}`)) {
    if (nested !== copy) nested.remove()
  }
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}
