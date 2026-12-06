/**
 * The shared glossary of the courses (reading levels, proposal B): each
 * notion is written once, with one definition per school year, and the
 * course pages explain it to a reader who has not learned it yet.
 *
 * Format of `glossaire.md` (a `##` title per notion, then one line per key):
 *   ## Dérivée
 *   - formes : dérivée, dérivées, nombre dérivé
 *   - apprise en : Première
 *   - 3ème : La pente de la courbe en un point.
 *   - Première : La pente de la tangente en a.
 *   - source : ISO 80000-2
 *   - lien : https://www.iso.org/fr/standard/64973.html
 * Text before the first `##` is free. Reading is tolerant: a wrong line gives a
 * warning on its line and is skipped; an entry without year or definition is
 * skipped.
 */
import { slugify } from '../../catalog/domain/slug.ts'
import { findGrade, type GradeScale } from './grades.ts'
import { FORMS_SEPARATOR, GLOSSARY_KEYS, GLOSSARY_LINK_PATTERN } from './readingRules.ts'

export interface Definition {
  /** Id of the school year the text is written for. */
  readonly grade: string
  readonly text: string
}

export interface GlossaryEntry {
  /** Slug of the term, e.g. `derivee`. */
  readonly id: string
  readonly term: string
  /** Words of the course text that this entry explains, as written. */
  readonly forms: readonly string[]
  /** Id of the school year where the notion is learned. */
  readonly learnedAt: string
  /** Definitions, in the order of the years. */
  readonly definitions: readonly Definition[]
  readonly source?: string
  /** Web address of the page of the standard. */
  readonly link?: string
}

export type GlossaryWarningCode =
  | 'missing-learned-grade'
  | 'missing-definition'
  | 'unknown-grade'
  | 'invalid-glossary-line'
  | 'duplicate-term'
  | 'invalid-link'

export interface GlossaryWarning {
  readonly code: GlossaryWarningCode
  /** 1-based line in the glossary file. */
  readonly line: number
  readonly detail: string
}

const TITLE = /^##[ \t]+(.+?)[ \t]*$/
const KEY_LINE = /^[-*][ \t]+([^:]+?)[ \t]*:[ \t]*(.+?)[ \t]*$/
const LIST_LINE = /^[-*][ \t]/

interface Draft {
  term: string
  line: number
  forms?: string[]
  learnedAt?: string
  learnedUnknown?: boolean
  definitions: Definition[]
  source?: string
  link?: string
}

export function readGlossary(
  text: string,
  scale: GradeScale,
): { entries: GlossaryEntry[]; warnings: GlossaryWarning[] } {
  const entries: GlossaryEntry[] = []
  const warnings: GlossaryWarning[] = []
  let draft: Draft | undefined

  const close = () => {
    if (draft === undefined) return
    const { term, line } = draft
    const id = slugify(term)
    if (draft.learnedAt === undefined) {
      if (!draft.learnedUnknown)
        warnings.push({ code: 'missing-learned-grade', line, detail: term })
    } else if (draft.definitions.length === 0) {
      warnings.push({ code: 'missing-definition', line, detail: term })
    } else if (entries.some((entry) => entry.id === id)) {
      warnings.push({ code: 'duplicate-term', line, detail: term })
    } else {
      const rank = (grade: string) => findGrade(scale, grade)?.rank ?? 0
      entries.push({
        id,
        term,
        forms: draft.forms ?? [term],
        learnedAt: draft.learnedAt,
        definitions: [...draft.definitions].sort((a, b) => rank(a.grade) - rank(b.grade)),
        ...(draft.source === undefined ? {} : { source: draft.source }),
        ...(draft.link === undefined ? {} : { link: draft.link }),
      })
    }
    draft = undefined
  }

  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .forEach((raw, index) => {
      const line = index + 1
      const title = TITLE.exec(raw)
      if (title?.[1] !== undefined) {
        close()
        draft = { term: title[1], line, definitions: [] }
        return
      }
      if (draft === undefined || raw.trim() === '') return
      const keyed = KEY_LINE.exec(raw)
      if (keyed?.[1] === undefined || keyed[2] === undefined) {
        if (LIST_LINE.test(raw)) {
          warnings.push({ code: 'invalid-glossary-line', line, detail: raw.trim() })
        }
        return
      }
      const [, key, value] = keyed
      switch (slugify(key)) {
        case slugify(GLOSSARY_KEYS.forms):
          draft.forms = value
            .split(FORMS_SEPARATOR)
            .map((form) => form.trim())
            .filter((form) => form !== '')
          return
        case slugify(GLOSSARY_KEYS.source):
          draft.source = value
          return
        case slugify(GLOSSARY_KEYS.link):
          if (GLOSSARY_LINK_PATTERN.test(value)) draft.link = value
          else warnings.push({ code: 'invalid-link', line, detail: value })
          return
        case slugify(GLOSSARY_KEYS.learnedAt): {
          const grade = findGrade(scale, value)
          if (grade === undefined) {
            draft.learnedUnknown = true
            warnings.push({ code: 'unknown-grade', line, detail: value })
          } else draft.learnedAt = grade.id
          return
        }
        default: {
          const grade = findGrade(scale, key)
          if (grade === undefined) warnings.push({ code: 'unknown-grade', line, detail: key })
          else draft.definitions.push({ grade: grade.id, text: value })
        }
      }
    })
  close()
  return { entries, warnings }
}

/** Whether a reader in the year of rank `readerRank` has not learned the notion yet. */
export function needsExplanation(
  entry: GlossaryEntry,
  readerRank: number,
  scale: GradeScale,
): boolean {
  const learned = findGrade(scale, entry.learnedAt)
  return learned !== undefined && readerRank < learned.rank
}

/**
 * The definition written for the latest year the reader has reached, or the
 * simplest one when every definition is written for a later year.
 */
export function definitionFor(
  entry: GlossaryEntry,
  readerRank: number,
  scale: GradeScale,
): Definition | undefined {
  const rank = (definition: Definition) => findGrade(scale, definition.grade)?.rank ?? 0
  const reached = entry.definitions.filter((definition) => rank(definition) <= readerRank)
  return reached[reached.length - 1] ?? entry.definitions[0]
}
