/**
 * The publication file of the site (`content/version.json`), written by the
 * build and read again by the installed application to know whether a newer
 * publication is online and what it brings (« Nouveautés »).
 */
import type { PublishedCourse, SiteVersion } from '../domain/releaseNotes.ts'

export const SITE_VERSION_FILE = 'version.json'
const SCHEMA_VERSION = 1

/** FNV-1a, 32 bits: a short and stable fingerprint, not a security measure. */
const FNV = { offset: 0x811c9dc5, prime: 0x01000193 } as const
const HEX = 16
const FINGERPRINT_LENGTH = 8

export interface SiteVersionDocument extends SiteVersion {
  readonly schemaVersion: number
}

function fingerprint(text: string): string {
  let hash: number = FNV.offset
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, FNV.prime) >>> 0
  }
  return hash.toString(HEX).padStart(FINGERPRINT_LENGTH, '0')
}

export function toSiteVersion(input: {
  site: SiteVersion['site']
  courses: readonly PublishedCourse[]
}): SiteVersionDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    version: fingerprint(JSON.stringify([input.site, input.courses])),
    site: input.site,
    courses: input.courses,
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

function isCourse(value: unknown): value is PublishedCourse {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    (typeof value.updatedAt === 'string' || value.updatedAt === null) &&
    typeof value.path === 'boolean'
  )
}

/** The publication read from the network, or undefined when it is not one. */
export function readSiteVersion(value: unknown): SiteVersionDocument | undefined {
  if (!isRecord(value) || value.schemaVersion !== SCHEMA_VERSION) return undefined
  const { version, site, courses } = value
  if (typeof version !== 'string' || !isRecord(site) || typeof site.commit !== 'string')
    return undefined
  if (!(typeof site.date === 'string' || site.date === null)) return undefined
  if (!Array.isArray(courses) || !courses.every(isCourse)) return undefined
  return {
    schemaVersion: SCHEMA_VERSION,
    version,
    site: { commit: site.commit, date: site.date },
    courses,
  }
}
