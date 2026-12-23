/**
 * The pieces of a course read aloud, in the order of the page: headings,
 * paragraphs, items of lists, formulas on their own, captions. What is seen
 * rather than read is said in words (config/reading-aloud.json): a formula
 * as a teacher reads it (domain/mathSpeech.ts), a drawing by its text, a
 * Mermaid diagram by its boxes and arrows (domain/diagramSpeech.ts), a table
 * explained line by line (domain/tableSpeech.ts). Code, buttons and closed
 * parts are not read; the boxes « Facile à lire » have their own play button
 * (easyReadButtons.ts) and are left out of the course.
 *
 * Each piece keeps its element, and where each letter of its text comes from
 * in the page: the sentence heard can then be lit up (sentenceRange).
 */
import { codeSpeech } from '../domain/codeSpeech.ts'
import { diagramSpeech } from '../domain/diagramSpeech.ts'
import { mathSpeech, type MathNode } from '../domain/mathSpeech.ts'
import { plainReplacements, type Replacement } from '../domain/plainSpeech.ts'
import { fill, type Pauses, type SpokenWords } from '../domain/spokenWords.ts'
import { tableSpeech } from '../domain/tableSpeech.ts'

export interface SpeakableBlock {
  readonly element: HTMLElement
  /** One space between words, as the voice reads it. */
  readonly text: string
  /** Silence after the block, in seconds (longer after a heading). */
  readonly pause: number
  /** The part of the page saying text[start, end), to light it up. */
  rangeOf(start: number, end: number): Range | undefined
}

export const EASY_READ = 'details.easy-read'
const READ = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, figcaption, blockquote, .math-block'
const TABLE = 'table'
const DIAGRAM = 'figure.diagram'
/**
 * Never read, nor anything inside. A word of the glossary is a button, read;
 * its definition is a tooltip, not read. The table of contents (nav) is not text.
 */
const SKIPPED =
  'nav, pre, code.block, .code-block, .code-output, button:not(.glossary-word), [role="tooltip"], [hidden], [aria-hidden="true"], .katex-html, .katex-mathml, summary, annotation'
/** Inside a read element, but read on their own: not read twice. */
const NESTED = 'ul, ol, p, table, blockquote, dl, .math-block, figure.diagram'

interface Options {
  /** Parts left out (the boxes « Facile à lire » when the course is read). */
  readonly leaveOut?: string
}

export function speakableBlocks(
  root: HTMLElement,
  words: SpokenWords,
  { leaveOut }: Options = {},
): SpeakableBlock[] {
  const blocks: SpeakableBlock[] = []
  const never = [leaveOut, ...words.skip].filter(Boolean).join(', ')
  const outside = (element: Element) =>
    !(never && element.closest(never)) && !element.closest(SKIPPED) && !closedPart(element, root)
  for (const element of root.querySelectorAll<HTMLElement>(`${READ}, ${TABLE}, ${DIAGRAM}`)) {
    if (!outside(element)) continue
    if (element.parentElement?.closest(`${TABLE}, ${DIAGRAM}`)) continue
    if (element.matches(TABLE)) {
      blocks.push(...tableBlocks(element as HTMLTableElement, words))
      continue
    }
    if (element.matches(DIAGRAM)) {
      const block = diagramBlock(element, words)
      if (block) blocks.push(block)
      continue
    }
    // A quotation made of paragraphs is read paragraph by paragraph.
    if (element.localName === 'blockquote' && element.querySelector(READ)) continue
    const spoken = new SpokenText()
    spoken.collect(element, element, words)
    const block = spoken.block(element, words, {
      pause: pauseAfter(element, words.pauses),
      finalStop: true,
    })
    if (block) blocks.push(block)
  }
  return blocks
}

/** A heading is followed by a longer silence, an item of a list by a shorter one. */
function pauseAfter(element: Element, pauses: Pauses): number {
  if (/^h[1-6]$/.test(element.localName)) return pauses.heading
  if (/^(li|dt|dd|tr)$/.test(element.localName)) return pauses.item
  return pauses.block
}

/** Inside a closed <details> (a hidden demonstration), the root excepted. */
function closedPart(element: Element, root: HTMLElement): boolean {
  const details = element.closest('details:not([open])')
  return details !== null && details !== root && root.contains(details)
}

/**
 * Text being built for the voice, with, for each letter, the text node and
 * offset it comes from, or the element it stands for (a formula, a drawing).
 */
class SpokenText {
  private text = ''
  private readonly owners: Array<Text | Element> = []
  private readonly offsets: number[] = []

  private push(char: string, owner: Text | Element, offset: number) {
    if (/\s/.test(char)) {
      if (this.text === '' || this.text.endsWith(' ')) return
      char = ' '
    }
    this.text += char
    this.owners.push(owner)
    this.offsets.push(offset)
  }

  /** Words that stand for a whole element. */
  atom(said: string, element: Element) {
    if (!said) return
    this.push(' ', element, 0)
    for (const char of said) this.push(char, element, 0)
    this.push(' ', element, 0)
  }

  collect(node: Node, root: Element, words: SpokenWords) {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const value = child.nodeValue ?? ''
        for (let index = 0; index < value.length; index++)
          this.push(value[index] ?? '', child as Text, index)
        continue
      }
      if (!(child instanceof Element)) continue
      if (child.matches('.katex')) {
        const math = child.querySelector('math')
        this.atom(
          math ? mathSpeech(math as unknown as MathNode, words.math) : words.math.formula,
          child,
        )
      } else if (child.localName === 'img') {
        const alt = child.getAttribute('alt')?.trim()
        if (alt) this.atom(fill(words.drawing.image, { alt: alt.replace(/[.\s]+$/, '') }), child)
      } else if (child.localName === 'code' && !child.closest('pre'))
        this.atom(codeSpeech(child.textContent ?? '', words.code), child)
      else if (child.localName === 'br') this.push(' ', child, 0)
      else if (
        !child.matches(SKIPPED) &&
        !(words.skip.length > 0 && child.matches(words.skip.join(', '))) &&
        !(child !== root && child.matches(NESTED))
      )
        this.collect(child, root, words)
    }
  }

  /**
   * Replaces parts of the text (plainSpeech.ts); the words put in come from
   * the place of what they replace, so the sentence can still be lit up.
   */
  private rewrite(replacements: readonly Replacement[]) {
    let text = ''
    const owners: Array<Text | Element> = []
    const offsets: number[] = []
    const keep = (index: number) => {
      const owner = this.owners[index]
      if (!owner) return
      text += this.text[index]
      owners.push(owner)
      offsets.push(this.offsets[index] ?? 0)
    }
    let at = 0
    for (const { start, end, said } of replacements) {
      while (at < start) keep(at++)
      const owner = this.owners[start]
      if (owner)
        for (const char of said) {
          text += char
          owners.push(owner)
          offsets.push(this.offsets[start] ?? 0)
        }
      at = end
    }
    while (at < this.text.length) keep(at++)
    this.text = text
    this.owners.splice(0, this.owners.length, ...owners)
    this.offsets.splice(0, this.offsets.length, ...offsets)
  }

  /**
   * The text as the voice says it: running text in words (units, symbols,
   * numbers), one space between words, none before a punctuation mark, and
   * a full stop at the end of a heading or an item, so the voice ends it
   * with a falling tone.
   */
  block(
    element: HTMLElement,
    words: SpokenWords,
    { pause = 0, finalStop = false }: { pause?: number; finalStop?: boolean } = {},
  ): SpeakableBlock | undefined {
    this.rewrite(plainReplacements(this.text, words.plain))
    const kept: number[] = []
    for (let index = 0; index < this.text.length; index++) {
      const char = this.text[index]
      const next = this.text[index + 1]
      const space = char !== undefined && /\s/.test(char)
      if (space && (kept.length === 0 || next === undefined || /\s/.test(next))) continue
      if (space && /[.,;!?)]/.test(next ?? '')) continue
      kept.push(index)
    }
    let text = kept
      .map((index) => (/\s/.test(this.text[index] ?? '') ? ' ' : this.text[index]))
      .join('')
    if (!text.replace(/[\s.,;:]/g, '')) return undefined
    const owners = kept.map((index) => this.owners[index])
    const offsets = kept.map((index) => this.offsets[index] ?? 0)
    if (finalStop && !/[.!?…:;]$/.test(text)) {
      text += '.'
      owners.push(owners[owners.length - 1])
      offsets.push(offsets[offsets.length - 1] ?? 0)
    }
    return {
      element,
      text,
      pause,
      rangeOf(start, end) {
        const first = owners[start]
        const last = owners[end - 1]
        if (!first || !last || typeof document === 'undefined') return undefined
        const range = document.createRange()
        if (first instanceof Text) range.setStart(first, offsets[start] ?? 0)
        else range.setStartBefore(first)
        if (last instanceof Text)
          range.setEnd(last, Math.min((offsets[end - 1] ?? 0) + 1, last.length))
        else range.setEndAfter(last)
        return range
      },
    }
  }
}

/** The spoken text of a cell, a caption: formulas in words. */
function cellText(element: Element | null | undefined, words: SpokenWords): string {
  if (!element) return ''
  const spoken = new SpokenText()
  spoken.collect(element, element, words)
  return spoken.block(element as HTMLElement, words)?.text ?? ''
}

/** A whole element said in words: one block lighting it up whole. */
function wholeBlock(
  element: HTMLElement,
  said: string,
  words: SpokenWords,
  pause: number,
): SpeakableBlock | undefined {
  const spoken = new SpokenText()
  spoken.atom(said, element)
  return spoken.block(element, words, { pause, finalStop: true })
}

function tableBlocks(table: HTMLTableElement, words: SpokenWords): SpeakableBlock[] {
  const lines = [...table.rows]
  const headLine =
    lines.find((line) => line.parentElement?.localName === 'thead') ??
    (lines[0] && [...lines[0].cells].every((cell) => cell.localName === 'th')
      ? lines[0]
      : undefined)
  const bodyLines = lines.filter((line) => line !== headLine)
  const headers = headLine ? [...headLine.cells].map((cell) => cellText(cell, words)) : undefined
  const caption = cellText(table.caption, words)
  const spoken = tableSpeech(
    {
      ...(caption ? { caption } : {}),
      ...(headers ? { headers } : {}),
      rows: bodyLines.map((line) => [...line.cells].map((cell) => cellText(cell, words))),
    },
    words.table,
  )
  const intro = wholeBlock(headLine ?? table, spoken.intro, words, words.pauses.item)
  const rows = bodyLines.flatMap((line, index) => {
    const block = wholeBlock(line, spoken.rows[index] ?? '', words, words.pauses.item)
    return block ? [block] : []
  })
  return intro ? [intro, ...rows] : rows
}

function diagramBlock(figure: HTMLElement, words: SpokenWords): SpeakableBlock | undefined {
  const source = figure.querySelector('.diagram-code code')?.textContent ?? ''
  const alt = figure.querySelector('img')?.getAttribute('alt') ?? ''
  return wholeBlock(figure, diagramSpeech(source, alt, words.drawing), words, words.pauses.block)
}
