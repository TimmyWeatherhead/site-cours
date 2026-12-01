/**
 * Credits of the courses (V16), read from the root `index.md`.
 *
 * Contract (documented field names, the only place where they live):
 *   auteur: Timmy Weatherhead     to whom the courses are attributed
 *   licence: CC BY-SA 4.0         licence of the courses
 * Both are optional. Reading is tolerant: a list instead of a text gives an
 * `invalid-value` warning and is ignored.
 */
import type { FrontMatterValue } from './frontMatter.ts'
import { optional } from './optional.ts'

export interface Credits {
  readonly author?: string
  readonly licence?: string
}

export interface CreditsWarning {
  readonly code: 'invalid-value'
  /** Name of the field concerned. */
  readonly detail: string
}

const AUTHOR = 'auteur'
const LICENCE = 'licence'
/** Fields of the root index.md read here. */
export const CREDIT_FIELDS = [AUTHOR, LICENCE] as const

export function readCredits(fields: ReadonlyMap<string, FrontMatterValue>): {
  credits: Credits
  warnings: CreditsWarning[]
} {
  const warnings: CreditsWarning[] = []
  const text = (field: string): string | undefined => {
    const value = fields.get(field)
    if (value === undefined) return undefined
    if (typeof value === 'object') {
      warnings.push({ code: 'invalid-value', detail: field })
      return undefined
    }
    return String(value)
  }
  const credits: Credits = {
    ...optional('author', text(AUTHOR)),
    ...optional('licence', text(LICENCE)),
  }
  return { credits, warnings }
}
