/**
 * The publication last seen, as the site kept it before the package
 * `nouveautes` (until 2026-12-27): read again, so that a visitor does not lose
 * what changed since the last visit.
 */
import type { Publication } from 'nouveautes/publication'
import { toPublication, type PublishedCourse } from '../domain/sitePublication.ts'

/** Older than any publication of today, whose version is the time of its build. */
const BEFORE_ANY_BUILD = new Date(0).toISOString()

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

export function readOlderPublication(value: unknown): Publication | undefined {
  if (!isRecord(value) || value.schemaVersion !== 1) return undefined
  const { site, courses } = value
  if (!isRecord(site) || typeof site.commit !== 'string') return undefined
  if (!Array.isArray(courses) || !courses.every(isCourse)) return undefined
  return toPublication({ builtAt: BEFORE_ANY_BUILD, commit: site.commit, courses })
}
