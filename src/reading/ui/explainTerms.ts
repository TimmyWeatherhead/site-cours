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
const OPEN_CLASS = 'glossary-term--open'
const POP_CLASS = 'glossary-pop'
const NEW_NOTE = 'nouveau pour ta classe'
const SKIPPED = `h1, h2, h3, h4, h5, h6, a, code, pre, button, summary, svg, figure, .katex, .mermaid, .${TERM_CLASS}`
/** The definition is written for this year (not where it comes from: that is the source). */
const LEVEL = 'niveau '
const SOURCE = 'source : '
const SVG_NS = 'http://www.w3.org/2000/svg'
/** The chain link icon of the source, drawn like the link of the titles. */
const LINK_ICON_PATHS = [
  'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7',
  'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
]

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
  /* A touch inside an open explanation (its source link) leaves it open. */
  if (target.closest(`.${POP_CLASS}`)) return
  const term = target.closest(`.${TERM_CLASS}`)
  for (const other of Array.from(root.querySelectorAll(`.${TERM_CLASS}`))) {
    const open = other === term && !other.classList.contains(OPEN_CLASS)
    other.classList.toggle(OPEN_CLASS, open)
    other.querySelector('button')?.setAttribute('aria-expanded', String(open))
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
  /* The word is a button; its explanation sits beside it, so that the source link is a real link. */
  const term = document.createElement('span')
  term.className = fresh ? `${TERM_CLASS} ${NEW_CLASS}` : TERM_CLASS
  term.dataset.text = word
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'glossary-word'
  button.textContent = word
  button.setAttribute('aria-expanded', 'false')
  const pop = document.createElement('span')
  pop.className = POP_CLASS
  pop.setAttribute('role', 'tooltip')
  const strong = document.createElement('strong')
  strong.textContent = entry.term
  pop.append(strong, ` : ${definition?.text ?? ''}`)
  const year = definition && findGrade(options.scale, definition.grade)?.name
  const level = [fresh && NEW_NOTE, year && LEVEL + year].filter(Boolean).join(' · ')
  if (level !== '') pop.append(note('glossary-level', level))
  if (entry.source !== undefined) {
    const source = note('glossary-source', SOURCE + entry.source)
    if (entry.link !== undefined) source.append(' ', sourceLink(entry.link, entry.source))
    pop.append(source)
  }
  term.append(button, pop)
  return term
}

function note(className: string, text: string): HTMLElement {
  const small = document.createElement('small')
  small.className = className
  small.textContent = text
  return small
}

/** The small link icon that opens the page of the standard in a new tab. */
function sourceLink(href: string, source: string): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = href
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.className = 'glossary-source-link'
  const label = `Ouvrir la norme ${source} (nouvel onglet)`
  link.setAttribute('aria-label', label)
  link.title = label
  const icon = document.createElementNS(SVG_NS, 'svg')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.setAttribute('aria-hidden', 'true')
  for (const d of LINK_ICON_PATHS) {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    icon.append(path)
  }
  link.append(icon)
  return link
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
  /** Web address of the page of the standard. */
  readonly link?: string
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
      ...(entry.link === undefined ? {} : { link: entry.link }),
      fresh:
        options.readerRank !== undefined &&
        needsExplanation(entry, options.readerRank, options.scale),
    }
  })
}
