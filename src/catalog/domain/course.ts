/**
 * Interpretation of one Markdown file of the content directory.
 *
 * A file is a course exactly when its front matter has a `titre`; any other
 * file is ignored and reported (`not-a-course`). Contract (documented field
 * names, the only place where they live; all optional except `titre`):
 *   titre: La POO en Python     tags: [python, poo]     niveau: debutant-avance
 *   ordre: 1                    resume: Texte court.     serie: poo
 *   matiere: informatique       chapitre: python         brouillon: oui | non
 *   classe: terminale           (school year, for the reading levels)
 *   metiers: [Maintenance]  (careers of the « Métiers » page the course is useful to)
 *   id: Timmy-IND-ACQ-RIDE-001  (stable reference in Timmy's catalogue)
 *
 * Reading is tolerant: a wrong value or an unknown field gives a warning on
 * its line and is ignored; the course is kept. Where the course goes in the
 * catalog (subject and chapter from its folders, or `matiere` / `chapitre`)
 * is decided when the catalog is assembled.
 */
import {
  readFrontMatter,
  type FrontMatterValue,
  type FrontMatterWarningCode,
} from './frontMatter.ts'
import { resolveLevel, type LevelRange, type LevelScale, type LevelWarningCode } from './levels.ts'
import { GRADE_FIELD } from '../../reading/domain/readingRules.ts'
import { optional } from './optional.ts'
import { slugify } from './slug.ts'

export interface Course {
  /** Slug of the file name without extension, e.g. `poo`. */
  readonly id: string
  /** Stable reference in Timmy's catalogue, e.g. `Timmy-RDM-BAS-HMOD-001`; not the address. */
  readonly reference?: string
  readonly title: string
  readonly tags: readonly string[]
  readonly level?: LevelRange
  readonly order?: number
  readonly summary?: string
  /** Slug of the series: courses of a chapter with the same series are versions of one course. */
  readonly series?: string
  /** Subject declared in the front matter, instead of the folder. */
  readonly subject?: string
  /** Chapter declared in the front matter, instead of the folder. */
  readonly chapter?: string
  /** School year of the course as written (`classe`), checked against the scale by the build. */
  readonly grade?: string
  /** Tracks of studies the course belongs to (`filiere`: lycée, BUT, prépa…), several for a shared course. */
  readonly tracks?: readonly string[]
  /** Careers (sector, function or post of `metiers.md`) the course declares itself useful to. */
  readonly careers?: readonly string[]
  /** A draft is read and checked but not published. */
  readonly draft: boolean
  /** Markdown text after the front matter. */
  readonly body: string
  /** 1-based line of the body's first line in the file, for render warnings. */
  readonly bodyFirstLine: number
}

export type CourseWarningCode =
  FrontMatterWarningCode | LevelWarningCode | 'not-a-course' | 'invalid-value' | 'unknown-field'

export interface CourseWarning {
  readonly code: CourseWarningCode
  /** 1-based line number in the file. */
  readonly line: number
  readonly detail: string
}

const FIELDS = {
  title: 'titre',
  tags: 'tags',
  level: 'niveau',
  order: 'ordre',
  summary: 'resume',
  series: 'serie',
  subject: 'matiere',
  chapter: 'chapitre',
  draft: 'brouillon',
  grade: GRADE_FIELD,
  tracks: 'filiere',
  careers: 'metiers',
} as const
/** Every field of the front matter of a course that the site reads. */
export const COURSE_FIELDS: readonly string[] = Object.values(FIELDS)
/** The reference of a course, shown and searched; its address comes from its file name, not from `id`. */
const REFERENCE_FIELD = 'id'
const KNOWN_FIELDS: readonly string[] = [...COURSE_FIELDS, REFERENCE_FIELD]
const DRAFT_VALUES: Readonly<Record<string, boolean>> = { oui: true, non: false }
const MARKDOWN_EXTENSION = /\.md$/i

export function readCourse(
  fileName: string,
  text: string,
  scale: LevelScale,
): { course: Course | undefined; scale: LevelScale; warnings: CourseWarning[] } {
  const normalized = text.replace(/\r\n?/g, '\n')
  const { fields, body, warnings: frontMatterWarnings } = readFrontMatter(normalized)
  const lineOf = fieldLineFinder(normalized)
  const warnings: CourseWarning[] = [...frontMatterWarnings]
  const invalid = (field: string): undefined => {
    warnings.push({ code: 'invalid-value', line: lineOf(field), detail: field })
    return undefined
  }
  const textField = (field: string): string | undefined => {
    const value = fields.get(field)
    if (value === undefined) return undefined
    return typeof value === 'object' ? invalid(field) : String(value)
  }

  const title = textField(FIELDS.title)
  if (title === undefined) {
    warnings.push({ code: 'not-a-course', line: 1, detail: fileName })
    return { course: undefined, scale, warnings }
  }

  const level = resolveLevel(fields.get(FIELDS.level), scale)
  for (const warning of level.warnings) {
    warnings.push({ ...warning, line: lineOf(FIELDS.level) })
  }

  const order = fields.get(FIELDS.order)
  const draftText = textField(FIELDS.draft)
  const draft = draftText === undefined ? false : DRAFT_VALUES[slugify(draftText)]
  if (draft === undefined) invalid(FIELDS.draft)
  const series = textField(FIELDS.series)
  const course: Course = {
    id: slugify(fileName.replace(MARKDOWN_EXTENSION, '')),
    ...optional('reference', textField(REFERENCE_FIELD)),
    title,
    tags: readTags(fields.get(FIELDS.tags)),
    ...optional('level', level.range),
    ...optional(
      'order',
      order === undefined || typeof order === 'number' ? order : invalid(FIELDS.order),
    ),
    ...optional('summary', textField(FIELDS.summary)),
    ...optional('series', series === undefined ? undefined : slugify(series)),
    ...optional('subject', textField(FIELDS.subject)),
    ...optional('chapter', textField(FIELDS.chapter)),
    ...optional('grade', textField(FIELDS.grade)),
    ...optional(
      'tracks',
      fields.has(FIELDS.tracks) ? readTags(fields.get(FIELDS.tracks)) : undefined,
    ),
    ...optional(
      'careers',
      fields.has(FIELDS.careers) ? readTags(fields.get(FIELDS.careers)) : undefined,
    ),
    draft: draft ?? false,
    body,
    bodyFirstLine: normalized.split('\n').length - body.split('\n').length + 1,
  }

  for (const field of fields.keys()) {
    if (!KNOWN_FIELDS.includes(field)) {
      warnings.push({ code: 'unknown-field', line: lineOf(field), detail: field })
    }
  }
  warnings.sort((a, b) => a.line - b.line)
  return { course, scale: level.scale, warnings }
}

function readTags(value: FrontMatterValue | undefined): string[] {
  if (value === undefined) return []
  const tags = typeof value === 'object' ? value : [String(value)]
  return [...new Set(tags)]
}

/** Finds the line of a field in the front matter (the reader does not keep it). */
function fieldLineFinder(text: string): (field: string) => number {
  const lines = text.split('\n')
  return (field) => {
    const pattern = new RegExp(`^\\s*${field}\\s*:`)
    const index = lines.findIndex((line, i) => i > 0 && pattern.test(line))
    return index === -1 ? 1 : index + 1
  }
}
