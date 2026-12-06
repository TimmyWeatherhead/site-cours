/**
 * The global settings of the site, in config/site.json: read at each
 * publication (tools/build-content.ts and tools/apply-site-config.ts, run by
 * deploy.yml). The file is reserved to the admin by .github/CODEOWNERS; the
 * site itself has no admin page, the admin acts by Git (use case decision of
 * 1 December 2026).
 *
 * A setting of the wrong type or an unknown one is reported, never guessed:
 * the publication then fails, and the published site stays as it was.
 */
import type { ReadingSettings } from '../reading/domain/readingSpeed.ts'

export interface SiteConfig {
  /** true: every address of the published site shows the maintenance page. */
  readonly maintenance: boolean
  /** false: the pages of the site cannot be printed (no button, no shortcut, nothing on paper). */
  readonly printing: boolean
  /** Paces of reading by school year and time to think (reading levels). */
  readonly reading: ReadingSettings
}

export const SITE_CONFIG_FILE = 'config/site.json'
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  maintenance: false,
  printing: true,
  reading: { reflectionMargin: 0, defaultWordsPerMinute: 200, wordsPerMinute: {} },
}

/** Keys that hold notes for the reader of the file, not settings. */
const COMMENT_KEY = '$comment'
/** Above this share, the margin to think is surely a mistake (300 % of the reading time). */
const MAX_REFLECTION_MARGIN = 3

export interface SiteConfigReading {
  readonly config: SiteConfig
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

type Fields = Record<string, unknown>

export function readSiteConfig(text: string): SiteConfigReading {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    return { config: DEFAULT_SITE_CONFIG, problems: [`fichier JSON illisible : ${String(error)}`] }
  }
  if (!isObject(raw)) {
    return { config: DEFAULT_SITE_CONFIG, problems: ['le fichier doit contenir un objet { … }'] }
  }
  const problems: string[] = []
  unknownKeys(raw, ['maintenance', 'printing', 'reading'], '', problems)
  const maintenance = readSwitch(raw, 'maintenance', problems)
  const printing = readSwitch(raw, 'printing', problems)
  const reading = readReading(raw.reading, problems)
  if (problems.length > 0) return { config: DEFAULT_SITE_CONFIG, problems }
  return { config: { maintenance, printing, reading }, problems }
}

/** A true/false setting, its default value when missing. */
function readSwitch(raw: Fields, key: 'maintenance' | 'printing', problems: string[]): boolean {
  const value = raw[key] ?? DEFAULT_SITE_CONFIG[key]
  if (typeof value === 'boolean') return value
  problems.push(`« ${key} » doit valoir true ou false, pas ${JSON.stringify(value)}`)
  return DEFAULT_SITE_CONFIG[key]
}

function readReading(raw: unknown, problems: string[]): ReadingSettings {
  const defaults = DEFAULT_SITE_CONFIG.reading
  if (raw === undefined) return defaults
  if (!isObject(raw)) {
    problems.push('« reading » doit être un objet { … }')
    return defaults
  }
  unknownKeys(
    raw,
    ['reflectionMargin', 'defaultWordsPerMinute', 'wordsPerMinute'],
    'reading.',
    problems,
  )
  const margin = raw.reflectionMargin ?? defaults.reflectionMargin
  if (typeof margin !== 'number' || margin < 0 || margin > MAX_REFLECTION_MARGIN) {
    problems.push(
      `« reading.reflectionMargin » doit être un nombre entre 0 et ${MAX_REFLECTION_MARGIN}, pas ${JSON.stringify(margin)}`,
    )
  }
  const pace = raw.defaultWordsPerMinute ?? defaults.defaultWordsPerMinute
  if (!isPace(pace)) {
    problems.push(
      `« reading.defaultWordsPerMinute » doit être un nombre de mots par minute, pas ${JSON.stringify(pace)}`,
    )
  }
  const paces = raw.wordsPerMinute ?? defaults.wordsPerMinute
  const byGrade: Record<string, number> = {}
  if (!isObject(paces)) {
    problems.push('« reading.wordsPerMinute » doit être un objet { "classe": mots par minute }')
  } else {
    for (const [grade, value] of Object.entries(paces)) {
      if (isPace(value)) byGrade[grade] = value
      else
        problems.push(
          `« reading.wordsPerMinute.${grade} » doit être un nombre de mots par minute, pas ${JSON.stringify(value)}`,
        )
    }
  }
  return {
    reflectionMargin: typeof margin === 'number' ? margin : defaults.reflectionMargin,
    defaultWordsPerMinute: isPace(pace) ? pace : defaults.defaultWordsPerMinute,
    wordsPerMinute: byGrade,
  }
}

function unknownKeys(fields: Fields, known: readonly string[], prefix: string, problems: string[]) {
  for (const key of Object.keys(fields)) {
    if (key === COMMENT_KEY || known.includes(key)) continue
    problems.push(
      `réglage inconnu « ${prefix}${key} » (réglages connus : ${known.map((name) => prefix + name).join(', ')})`,
    )
  }
}

function isObject(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPace(value: unknown): value is number {
  return typeof value === 'number' && value > 0
}
