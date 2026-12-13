/**
 * The protection of the courses, read from config/protection.json (reserved
 * to the admin, checked by `npm run check:config`): how many words a copy
 * keeps, and which AI crawlers are refused in robots.txt.
 */
import { isObject, unknownKeys, type Fields } from '../../config/domain/settingsFields.ts'

export interface ProtectionSettings {
  /** Words a copy of the text of a page keeps, before the source. */
  readonly maxCopiedWords: number
  /** User agents of the AI crawlers refused the whole site. */
  readonly aiCrawlers: readonly string[]
}

export interface ProtectionReading {
  readonly settings: ProtectionSettings
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

/** Below, a copy cannot even hold a sentence; above, it holds a whole part of a course. */
export const COPY_LIMIT_BOUNDS = { min: 5, max: 1000 } as const
/** The robots of the search engines: refusing them would take the site out of the results. */
export const SEARCH_ENGINE_ROBOTS = [
  'Googlebot',
  'Bingbot',
  'DuckDuckBot',
  'Qwantbot',
  '*',
] as const

const KEYS = ['copyLimit', 'aiCrawlers'] as const
const COPY_LIMIT_KEYS = ['maxWords'] as const
const USER_AGENT = /^[A-Za-z0-9._-]+$/
const EMPTY: ProtectionSettings = { maxCopiedWords: COPY_LIMIT_BOUNDS.min, aiCrawlers: [] }

export function readProtectionSettings(raw: unknown): ProtectionReading {
  if (!isObject(raw))
    return { settings: EMPTY, problems: ['le fichier doit contenir un objet { … }'] }
  const problems: string[] = []
  unknownKeys(raw, KEYS, '', problems)
  const maxCopiedWords = readMaxWords(raw.copyLimit, problems)
  const aiCrawlers = readCrawlers(raw, problems)
  return problems.length === 0
    ? { settings: { maxCopiedWords, aiCrawlers }, problems }
    : { settings: EMPTY, problems }
}

function readMaxWords(raw: unknown, problems: string[]): number {
  if (!isObject(raw)) {
    problems.push('« copyLimit » doit être un objet { "maxWords": … }')
    return EMPTY.maxCopiedWords
  }
  unknownKeys(raw, COPY_LIMIT_KEYS, 'copyLimit.', problems)
  const value = raw.maxWords
  const { min, max } = COPY_LIMIT_BOUNDS
  if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max)
    return value
  problems.push(`« copyLimit.maxWords » doit être un nombre entier de ${min} à ${max}`)
  return EMPTY.maxCopiedWords
}

function readCrawlers(raw: Fields, problems: string[]): string[] {
  const value = raw.aiCrawlers
  if (!Array.isArray(value) || value.length === 0) {
    problems.push('« aiCrawlers » doit être une liste non vide de noms de robots')
    return []
  }
  const names: string[] = []
  const searchEngines = SEARCH_ENGINE_ROBOTS.map((name) => name.toLowerCase())
  for (const name of value as unknown[]) {
    if (typeof name !== 'string' || !USER_AGENT.test(name))
      problems.push(`« aiCrawlers » : « ${String(name)} » n’est pas un nom de robot (user-agent)`)
    else if (searchEngines.includes(name.toLowerCase()))
      problems.push(
        `« aiCrawlers » : « ${name} » est le robot d’un moteur de recherche, le refuser retirerait le site des résultats`,
      )
    else names.push(name)
  }
  return names
}
