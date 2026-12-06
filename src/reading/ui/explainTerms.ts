/**
 * Words defined by a standard (point « définitions normées ») and words
 * explained (reading levels, proposal B): in the text of a course, every
 * notion of the shared glossary is lightly coloured with the gradient of the
 * site, never underlined; a hover, a touch or the keyboard opens the
 * definition written for the year of the reader (or of the course), with the
 * standard it comes from. A notion the reader's year has not learned yet is
 * flagged « nouveau pour ta classe ».
 *
 * Only the first occurrence of a notion in each section (`h2`) is marked, so
 * the text stays readable; every occurrence is counted for the word cloud.
 * Titles, links, code, formulas and diagrams are left alone. Calling it again
 * first puts the plain text back.
 */
import { definitionFor, needsExplanation, type GlossaryEntry } from '../domain/glossary.ts'
import { findGrade, type GradeScale } from '../domain/grades.ts'

const TERM_CLASS = 'glossary-term'
const NEW_CLASS = 'glossary-term--new'
const NEW_NOTE = 'nouveau pour ta classe'
const SKIPPED = `h1, h2, h3, h4, h5, h6, a, code, pre, button, summary, svg, figure, .katex, .mermaid, .${TERM_CLASS}`
const WRITTEN_FOR = 'écrit pour : '

export interface ExplainOptions {
  readonly glossary: readonly GlossaryEntry[]
  readonly scale: GradeScale
  /** Rank of the reader's year; undefined when the course is read at its own level. */
  readonly readerRank: number | undefined
  /** Rank of the year of the course; undefined when the course has none. */
  readonly courseRank: number | undefined
}

/** A notion of the glossary and how often the text of the course uses it. */
export interface TermCount {
  readonly entry: GlossaryEntry
  readonly count: number
}

/**
 * Marks the notions in `root` and returns how often each one is used, the
 * most used first (ties in the order of the glossary).
 */
export function explainTerms(root: HTMLElement, options: ExplainOptions): TermCount[] {
  clearTerms(root)
  const entryByForm = new Map<string, GlossaryEntry>()
  for (const entry of options.glossary) {
    for (const form of entry.forms) entryByForm.set(normalize(form), entry)
  }
  if (entryByForm.size === 0) return []
  const forms = [...entryByForm.keys()].sort((a, b) => b.length - a.length).map(escape)
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${forms.join('|')})(?![\\p{L}\\p{N}])`, 'giu')

  let seen = new Set<string>()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node instanceof Element && node.matches(SKIPPED)
        ? node.tagName === 'H2'
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  })
  const texts: { node: Text; section: number }[] = []
  let section = 0
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node instanceof Element) {
      if (node.tagName === 'H2') section++
    } else if (node instanceof Text && node.parentElement?.closest(SKIPPED) == null) {
      texts.push({ node, section })
    }
  }
  const counts = new Map<GlossaryEntry, number>()
  let current = 0
  for (const { node, section: index } of texts) {
    if (index !== current) {
      current = index
      seen = new Set()
    }
    markText(node, pattern, (word) => {
      const entry = entryByForm.get(normalize(word))
      if (entry === undefined) return undefined
      counts.set(entry, (counts.get(entry) ?? 0) + 1)
      if (seen.has(entry.id)) return undefined
      seen.add(entry.id)
      return termButton(word, entry, options)
    })
  }
  return options.glossary
    .flatMap((entry) => {
      const count = counts.get(entry)
      return count === undefined ? [] : [{ entry, count }]
    })
    .sort((a, b) => b.count - a.count)
}

/** The year whose definition is shown: the reader's, else the course's, else the last one. */
export function definitionRank(options: ExplainOptions): number {
  return options.readerRank ?? options.courseRank ?? Number.POSITIVE_INFINITY
}

/** Opens the explanation of the term `target` belongs to and closes the others. */
export function toggleTermFrom(root: HTMLElement, target: Element): void {
  const term = target.closest(`.${TERM_CLASS}`)
  for (const other of Array.from(root.querySelectorAll(`.${TERM_CLASS}`))) {
    other.setAttribute(
      'aria-expanded',
      String(other === term && other.getAttribute('aria-expanded') !== 'true'),
    )
  }
}

function clearTerms(root: HTMLElement) {
  for (const term of Array.from(root.querySelectorAll<HTMLElement>(`.${TERM_CLASS}`))) {
    const parent = term.parentNode
    term.replaceWith(document.createTextNode(term.dataset.text ?? ''))
    parent?.normalize()
  }
}

function markText(node: Text, pattern: RegExp, mark: (word: string) => HTMLElement | undefined) {
  const text = node.data
  const parts: (string | HTMLElement)[] = []
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const element = mark(match[0])
    if (element === undefined) continue
    parts.push(text.slice(last, match.index), element)
    last = match.index + match[0].length
  }
  if (parts.length === 0) return
  parts.push(text.slice(last))
  node.replaceWith(...parts.filter((part) => part !== ''))
}

function termButton(word: string, entry: GlossaryEntry, options: ExplainOptions): HTMLElement {
  const definition = definitionFor(entry, definitionRank(options), options.scale)
  const fresh =
    options.readerRank !== undefined && needsExplanation(entry, options.readerRank, options.scale)
  const button = document.createElement('button')
  button.type = 'button'
  button.className = fresh ? `${TERM_CLASS} ${NEW_CLASS}` : TERM_CLASS
  button.dataset.text = word
  button.setAttribute('aria-expanded', 'false')
  const shown = document.createElement('span')
  shown.className = 'glossary-word'
  shown.textContent = word
  const pop = document.createElement('span')
  pop.className = 'glossary-pop'
  pop.setAttribute('role', 'tooltip')
  const strong = document.createElement('strong')
  strong.textContent = entry.term
  const note = document.createElement('small')
  const year = definition && findGrade(options.scale, definition.grade)?.name
  note.textContent = [fresh && NEW_NOTE, year && WRITTEN_FOR + year, entry.source]
    .filter(Boolean)
    .join(' · ')
  pop.append(strong, ` : ${definition?.text ?? ''}`, note)
  button.append(shown, pop)
  return button
}

function normalize(word: string): string {
  return word.normalize('NFC').toLocaleLowerCase('fr')
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** A notion as the word cloud and the lexicon show it. */
export interface DescribedTerm {
  readonly id: string
  readonly term: string
  readonly count: number
  readonly definition: string
  /** Name of the year the definition is written for. */
  readonly year?: string
  readonly source?: string
  /** Not learned yet by the reader's year. */
  readonly fresh: boolean
}

/** The counted notions with the same definition as in the text. */
export function describeTerms(
  counts: readonly TermCount[],
  options: ExplainOptions,
): DescribedTerm[] {
  return counts.map(({ entry, count }) => {
    const definition = definitionFor(entry, definitionRank(options), options.scale)
    const year = definition && findGrade(options.scale, definition.grade)?.name
    return {
      id: entry.id,
      term: entry.term,
      count,
      definition: definition?.text ?? '',
      ...(year === undefined ? {} : { year }),
      ...(entry.source === undefined ? {} : { source: entry.source }),
      fresh:
        options.readerRank !== undefined &&
        needsExplanation(entry, options.readerRank, options.scale),
    }
  })
}
