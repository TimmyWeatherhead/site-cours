/**
 * The official texts cited by the courses (programmes of the Bulletin
 * officiel, national programmes of the BUT, RNCP sheets), read from the
 * registry of the course repository (`tools/official-sources.json`).
 *
 * Only a text whose address is secure and on a site of its authority (État
 * français, Union européenne, ONU: the domains of the registry) is kept, so
 * that a course never links to a site that is not official. Reading is
 * tolerant: a wrong text is left out with a warning, the others are kept.
 */
import { SECURE_ADDRESS } from './officialSourceRules.ts'

export interface OfficialSource {
  /** Id of the text in the registry, e.g. `cycle4-2026`. */
  readonly id: string
  /** Citation written exactly as in the « Programme officiel » line of the courses. */
  readonly citation: string
  /** Web address of the official text. */
  readonly url: string
  /** State of the text in the registry: `en vigueur`, `remplacé`, `abrogé`. */
  readonly status: string
}

export type OfficialSourceWarningCode =
  | 'invalid-official-sources'
  | 'invalid-official-source'
  | 'invalid-official-source-url'
  | 'unofficial-source-site'

export interface OfficialSourceWarning {
  readonly code: OfficialSourceWarningCode
  /** Id of the text concerned, or what is wrong with the file. */
  readonly detail: string
}

/** Where a known citation stands in a line of text, end excluded. */
export interface CitationMatch {
  readonly start: number
  readonly end: number
  readonly source: OfficialSource
}

const UNREADABLE = 'registre illisible'

export function readOfficialSources(text: string): {
  sources: OfficialSource[]
  warnings: OfficialSourceWarning[]
} {
  const registry = parse(text)
  if (registry === undefined) {
    return { sources: [], warnings: [{ code: 'invalid-official-sources', detail: UNREADABLE }] }
  }
  const domains = authorityDomains(registry.authorities)
  const sources: OfficialSource[] = []
  const warnings: OfficialSourceWarning[] = []
  for (const text of list(registry.texts)) {
    const read = readText(text, domains)
    if ('code' in read) warnings.push(read)
    else sources.push(read)
  }
  return { sources, warnings }
}

/**
 * The known citations of a line, in their order; where two citations
 * overlap, the longest one wins (a citation may contain a shorter one).
 */
export function findCitations(line: string, sources: readonly OfficialSource[]): CitationMatch[] {
  const longestFirst = [...sources].sort((a, b) => b.citation.length - a.citation.length)
  const matches: CitationMatch[] = []
  for (const source of longestFirst) {
    let start = line.indexOf(source.citation)
    while (start !== -1) {
      const end = start + source.citation.length
      if (!matches.some((match) => start < match.end && match.start < end)) {
        matches.push({ start, end, source })
      }
      start = line.indexOf(source.citation, end)
    }
  }
  return matches.sort((a, b) => a.start - b.start)
}

function readText(
  value: unknown,
  domains: ReadonlyMap<string, readonly string[]>,
): OfficialSource | OfficialSourceWarning {
  const fields = isRecord(value) ? value : {}
  const id = stringOf(fields.id)
  const citation = stringOf(fields.citation)
  const url = stringOf(fields.url)
  if (id === '' || citation === '') return { code: 'invalid-official-source', detail: id }
  if (!SECURE_ADDRESS.test(url)) return { code: 'invalid-official-source-url', detail: id }
  const sites = domains.get(stringOf(fields.authority)) ?? []
  if (!sites.some((site) => isOnSite(url, site))) {
    return { code: 'unofficial-source-site', detail: id }
  }
  return { id, citation, url, status: stringOf(fields.status) }
}

/** Whether the host of the address is the site or one of its sub-domains. */
function isOnSite(url: string, site: string): boolean {
  const host = new URL(url).hostname.toLowerCase()
  const domain = site.toLowerCase()
  return host === domain || host.endsWith(`.${domain}`)
}

function authorityDomains(value: unknown): Map<string, readonly string[]> {
  const domains = new Map<string, readonly string[]>()
  for (const authority of list(value)) {
    if (!isRecord(authority)) continue
    domains.set(stringOf(authority.id), list(authority.domains).map(stringOf).filter(Boolean))
  }
  return domains
}

function parse(text: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(text)
    return isRecord(value) ? value : undefined
  } catch {
    return undefined
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function list(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : []
}

function stringOf(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
