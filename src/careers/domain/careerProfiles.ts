/**
 * The career profiles (page « Métiers »): the sectors, functions and posts a
 * visitor chooses from, each with the courses it needs.
 *
 * Format of `metiers.md` (a `##` title per choice, then one line per key):
 *   ## Fonction : Méthodes
 *   - famille : Industrie : acquisition et production
 *   - description : Prépare la fabrication.
 *   - cours : [Torseurs](mathematiques/fil-2-geometrie-vecteurs/torseurs-statique.md)
 *   - à venir : Statique et résistance des matériaux
 *   ## Poste : Technicien supérieur
 *   - classe visée : BAC+2
 * Text before the first `##` is free. Reading is tolerant: a wrong line gives a
 * warning on its line and is skipped; a function without family is skipped.
 * The course links are returned as written; the build resolves them to ids.
 */
import { slugify } from '../../catalog/domain/slug.ts'
import { findGrade, type GradeScale } from '../../reading/domain/grades.ts'
import {
  CAREER_KEYS,
  CAREER_KINDS,
  KEYS_BY_KIND,
  type CareerKey,
  type CareerKind,
} from './careerRules.ts'

export interface CareerChoice {
  /** Slug of the name, e.g. `technicien-superieur`. */
  readonly id: string
  readonly name: string
  readonly description?: string
  /** Courses the choice needs, as written (links) or as ids once resolved. */
  readonly courses: readonly string[]
  /** Names of courses not written yet. */
  readonly upcoming: readonly string[]
}

export interface CareerFunction extends CareerChoice {
  /** Wide field grouping the functions, e.g. « Numérique ». */
  readonly family: string
  /** Sub-domain inside the family, e.g. « Production » in « Industrie ». */
  readonly subfamily?: string
}

export interface CareerPost extends CareerChoice {
  /** Id of the highest school year expected for the post. */
  readonly targetGrade?: string
}

export interface CareerProfiles {
  readonly sectors: readonly CareerChoice[]
  readonly functions: readonly CareerFunction[]
  readonly posts: readonly CareerPost[]
}

export type CareerWarningCode =
  | 'unknown-career-kind'
  | 'unknown-career-key'
  | 'invalid-career-line'
  | 'missing-family'
  | 'duplicate-career'
  | 'unknown-grade'

export interface CareerWarning {
  readonly code: CareerWarningCode
  /** 1-based line in the file. */
  readonly line: number
  readonly detail: string
}

const TITLE = /^##[ \t]+(.*?)[ \t]*$/
const KIND_AND_NAME = /^([^:]+?)[ \t]*:[ \t]*(.+)$/
const KEY_LINE = /^[-*][ \t]+([^:]+?)[ \t]*:[ \t]*(.+?)[ \t]*$/
const LIST_LINE = /^[-*][ \t]/
const LINK = /^\[[^\]]*\]\(([^)\s]+)\)$/

interface Draft {
  kind: CareerKind
  name: string
  line: number
  family?: string
  subfamily?: string
  description?: string
  targetGrade?: string
  courses: string[]
  upcoming: string[]
}

const kindOfWord = new Map(
  (Object.entries(CAREER_KINDS) as [CareerKind, string][]).map(([kind, word]) => [
    slugify(word),
    kind,
  ]),
)
const keyOfWord = new Map(
  (Object.entries(CAREER_KEYS) as [CareerKey, string][]).map(([key, word]) => [slugify(word), key]),
)

export function readCareerProfiles(
  text: string,
  scale: GradeScale,
): { profiles: CareerProfiles; warnings: CareerWarning[] } {
  const sectors: CareerChoice[] = []
  const functions: CareerFunction[] = []
  const posts: CareerPost[] = []
  const warnings: CareerWarning[] = []
  let draft: Draft | undefined
  let inUnknownEntry = false

  const close = () => {
    if (draft === undefined) return
    const { kind, name, line } = draft
    const choice: CareerChoice = {
      id: slugify(name),
      name,
      ...(draft.description === undefined ? {} : { description: draft.description }),
      courses: draft.courses,
      upcoming: draft.upcoming,
    }
    const taken = [sectors, functions, posts][['sector', 'function', 'post'].indexOf(kind)] ?? []
    if (taken.some((other) => other.id === choice.id)) {
      warnings.push({ code: 'duplicate-career', line, detail: name })
    } else if (kind === 'sector') sectors.push(choice)
    else if (kind === 'post') {
      const { courses, upcoming, ...rest } = choice
      posts.push({
        ...rest,
        ...(draft.targetGrade === undefined ? {} : { targetGrade: draft.targetGrade }),
        courses,
        upcoming,
      })
    } else if (draft.family === undefined) {
      warnings.push({ code: 'missing-family', line, detail: name })
    } else {
      const { id, courses, upcoming, ...rest } = choice
      functions.push({
        id,
        ...rest,
        family: draft.family,
        ...(draft.subfamily === undefined ? {} : { subfamily: draft.subfamily }),
        courses,
        upcoming,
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
        const parts = KIND_AND_NAME.exec(title[1])
        const kind = parts?.[1] === undefined ? undefined : kindOfWord.get(slugify(parts[1]))
        inUnknownEntry = kind === undefined || parts?.[2] === undefined
        if (kind === undefined || parts?.[2] === undefined) {
          warnings.push({ code: 'unknown-career-kind', line, detail: parts?.[1] ?? title[1] })
        } else draft = { kind, name: parts[2], line, courses: [], upcoming: [] }
        return
      }
      if (draft === undefined || inUnknownEntry || raw.trim() === '') return
      const keyed = KEY_LINE.exec(raw)
      if (keyed?.[1] === undefined || keyed[2] === undefined) {
        if (LIST_LINE.test(raw)) {
          warnings.push({ code: 'invalid-career-line', line, detail: raw.trim() })
        }
        return
      }
      const [, word, value] = keyed
      const key = keyOfWord.get(slugify(word))
      if (key === undefined || !KEYS_BY_KIND[draft.kind].includes(key)) {
        warnings.push({ code: 'unknown-career-key', line, detail: word })
        return
      }
      switch (key) {
        case 'family':
          draft.family = value
          return
        case 'subfamily':
          draft.subfamily = value
          return
        case 'description':
          draft.description = value
          return
        case 'upcoming':
          draft.upcoming.push(value)
          return
        case 'course': {
          const target = LINK.exec(value)?.[1]
          if (target === undefined) {
            warnings.push({ code: 'invalid-career-line', line, detail: value })
          } else draft.courses.push(target)
          return
        }
        case 'targetGrade': {
          const grade = findGrade(scale, value)
          if (grade === undefined) warnings.push({ code: 'unknown-grade', line, detail: value })
          else draft.targetGrade = grade.id
        }
      }
    })
  close()
  return { profiles: { sectors, functions, posts }, warnings }
}
