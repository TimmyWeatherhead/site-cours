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
import { isObject, unknownKeys, type Fields } from './domain/settingsFields.ts'

/** Who made the site and where its sources live, on GitHub. */
export interface SiteIdentity {
  /** The name of the site, in the middle of the header. */
  readonly siteName: string
  /** Shown in « Réalisé par … », in the margin and on printed pages. */
  readonly maker: string
  /** The GitHub account that owns both repositories. */
  readonly githubOwner: string
  /** The repository of the courses, read at each publication. */
  readonly coursesRepository: string
  /** The repository of the code of the site. */
  readonly siteRepository: string
  /** Where to write to the author, in the legal notice. */
  readonly contactEmail: string
}

/** « Nouveautés »: the installed application announces a new publication. */
export interface UpdateSettings {
  /** How often the open application asks whether a newer publication is online. */
  readonly checkEveryMinutes: number
  /** Lines shown in the sheet before « et N autres ». */
  readonly maxLines: number
}

export interface SiteConfig {
  /** true: every address of the published site shows the maintenance page. */
  readonly maintenance: boolean
  /** false: the pages of the site cannot be printed (no button, no shortcut, nothing on paper). */
  readonly printing: boolean
  /** false: no reading aloud on the site (no « $ écouter », no play button, no voice credited). */
  readonly readingAloud: boolean
  /** false: no « Métiers » page (no tab, no link in the menu, address not found). */
  readonly careers: boolean
  /** Paces of reading by school year and time to think (reading levels). */
  readonly reading: ReadingSettings
  readonly identity: SiteIdentity
  readonly updates: UpdateSettings
}

/** The pages the admin can switch off for the whole site. */
export type PageSwitches = Pick<SiteConfig, 'careers'>

export const SITE_CONFIG_FILE = 'config/site.json'
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  maintenance: false,
  printing: true,
  readingAloud: true,
  careers: true,
  reading: { reflectionMargin: 0, defaultWordsPerMinute: 200, wordsPerMinute: {} },
  identity: {
    siteName: 'Timmy Weatherhead',
    maker: 'Marklhor',
    githubOwner: 'TimmyWeatherhead',
    coursesRepository: 'Cours',
    siteRepository: 'site-cours',
    contactEmail: 'marklhor.info@proton.me',
  },
  updates: { checkEveryMinutes: 30, maxLines: 8 },
}

/** Above this share, the margin to think is surely a mistake (300 % of the reading time). */
const MAX_REFLECTION_MARGIN = 3
/** The names GitHub accepts for an account and for a repository. */
const GITHUB_ACCOUNT = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/
const GITHUB_REPOSITORY = /^[A-Za-z0-9._-]{1,100}$/
const EMAIL_ADDRESS = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
const GITHUB = 'https://github.com'

export interface SiteConfigReading {
  readonly config: SiteConfig
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

export function readSiteConfig(text: string): SiteConfigReading {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    return { config: DEFAULT_SITE_CONFIG, problems: [`fichier JSON illisible : ${String(error)}`] }
  }
  return parseSiteConfig(raw)
}

/** Same as readSiteConfig, for a file already read (imported by the browser code). */
export function parseSiteConfig(raw: unknown): SiteConfigReading {
  if (!isObject(raw)) {
    return { config: DEFAULT_SITE_CONFIG, problems: ['le fichier doit contenir un objet { … }'] }
  }
  const problems: string[] = []
  unknownKeys(
    raw,
    ['maintenance', 'printing', 'readingAloud', 'careers', 'reading', 'identity', 'updates'],
    '',
    problems,
  )
  const maintenance = readSwitch(raw, 'maintenance', problems)
  const printing = readSwitch(raw, 'printing', problems)
  const readingAloud = readSwitch(raw, 'readingAloud', problems)
  const careers = readSwitch(raw, 'careers', problems)
  const reading = readReading(raw.reading, problems)
  const identity = readIdentity(raw.identity, problems)
  const updates = readUpdates(raw.updates, problems)
  if (problems.length > 0) return { config: DEFAULT_SITE_CONFIG, problems }
  return {
    config: { maintenance, printing, readingAloud, careers, reading, identity, updates },
    problems,
  }
}

/**
 * The link of the footer and the contact. Neither leads to the repository of the
 * courses, which may be private: its pages would not be found.
 */
export function siteLinks(identity: SiteIdentity) {
  return {
    site: `${GITHUB}/${identity.githubOwner}/${identity.siteRepository}`,
    contact: `mailto:${identity.contactEmail}`,
  } as const
}

function readIdentity(raw: unknown, problems: string[]): SiteIdentity {
  const defaults = DEFAULT_SITE_CONFIG.identity
  const fields = readGroup(raw, 'identity', Object.keys(defaults), problems)
  if (!fields) return defaults
  const text = (key: keyof SiteIdentity, valid: (value: string) => boolean, expected: string) => {
    const value = fields[key] ?? defaults[key]
    if (typeof value === 'string' && valid(value)) return value
    problems.push(`« identity.${key} » doit être ${expected}, pas ${JSON.stringify(value)}`)
    return defaults[key]
  }
  return {
    siteName: text('siteName', (value) => value.trim() !== '', 'un nom non vide'),
    maker: text('maker', (value) => value.trim() !== '', 'un nom non vide'),
    githubOwner: text(
      'githubOwner',
      (value) => GITHUB_ACCOUNT.test(value),
      'un compte GitHub (lettres, chiffres, tirets)',
    ),
    coursesRepository: text(
      'coursesRepository',
      (value) => GITHUB_REPOSITORY.test(value),
      'un nom de dépôt GitHub',
    ),
    siteRepository: text(
      'siteRepository',
      (value) => GITHUB_REPOSITORY.test(value),
      'un nom de dépôt GitHub',
    ),
    contactEmail: text('contactEmail', (value) => EMAIL_ADDRESS.test(value), 'une adresse e-mail'),
  }
}

function readUpdates(raw: unknown, problems: string[]): UpdateSettings {
  const defaults = DEFAULT_SITE_CONFIG.updates
  const fields = readGroup(raw, 'updates', Object.keys(defaults), problems)
  if (!fields) return defaults
  const count = (key: keyof UpdateSettings) => {
    const value = fields[key] ?? defaults[key]
    if (typeof value === 'number' && Number.isInteger(value) && value >= 1) return value
    problems.push(
      `« updates.${key} » doit être un nombre entier à partir de 1, pas ${JSON.stringify(value)}`,
    )
    return defaults[key]
  }
  return { checkEveryMinutes: count('checkEveryMinutes'), maxLines: count('maxLines') }
}

/** A group of settings `{ … }`, undefined when missing or not an object. */
function readGroup(
  raw: unknown,
  name: string,
  known: readonly string[],
  problems: string[],
): Fields | undefined {
  if (raw === undefined) return undefined
  if (!isObject(raw)) {
    problems.push(`« ${name} » doit être un objet { … }`)
    return undefined
  }
  unknownKeys(raw, known, `${name}.`, problems)
  return raw
}

/** A true/false setting, its default value when missing. */
function readSwitch(
  raw: Fields,
  key: 'maintenance' | 'printing' | 'readingAloud' | 'careers',
  problems: string[],
): boolean {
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

function isPace(value: unknown): value is number {
  return typeof value === 'number' && value > 0
}
