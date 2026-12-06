import { describe, expect, it } from 'vitest'
import { readSiteVersion, toSiteVersion } from '../siteVersion.ts'

const courses = [
  { id: 'maths/a', title: 'A', updatedAt: '2026-12-01', path: false },
  { id: 'maths/parcours/b', title: 'B', updatedAt: null, path: true },
]
const site = { commit: 'abc123', date: '2026-12-06T10:00:00Z' }

describe('toSiteVersion', () => {
  it('names the publication by a short fingerprint of the site and of its courses', () => {
    const version = toSiteVersion({ site, courses })
    expect(version.schemaVersion).toBe(1)
    expect(version.version).toMatch(/^[0-9a-f]{8}$/)
    expect(version.courses).toEqual(courses)
    expect(toSiteVersion({ site, courses }).version).toBe(version.version)
  })

  it('gives another name as soon as a course or the code of the site changes', () => {
    const first = toSiteVersion({ site, courses }).version
    const changedCourse = courses.map((course, index) =>
      index === 0 ? { ...course, updatedAt: '2026-12-06' } : course,
    )
    expect(toSiteVersion({ site, courses: changedCourse }).version).not.toBe(first)
    expect(toSiteVersion({ site: { ...site, commit: 'def456' }, courses }).version).not.toBe(first)
  })
})

describe('readSiteVersion', () => {
  it('reads a publication written by the build', () => {
    const written = JSON.parse(JSON.stringify(toSiteVersion({ site, courses })))
    expect(readSiteVersion(written)).toEqual(toSiteVersion({ site, courses }))
  })

  it('refuses anything else', () => {
    expect(readSiteVersion(null)).toBeUndefined()
    expect(readSiteVersion({ schemaVersion: 2, version: 'x' })).toBeUndefined()
    expect(readSiteVersion({ schemaVersion: 1, version: 'x', site, courses: 'no' })).toBeUndefined()
  })
})
