import { describe, expect, it } from 'vitest'
import { readOlderPublication } from '../olderPublication.ts'

const older = {
  schemaVersion: 1,
  version: '0a1b2c3d',
  site: { commit: 'abc', date: '2026-12-06T10:00:00Z' },
  courses: [{ id: 'maths/a', title: 'A', updatedAt: '2026-12-01', path: false }],
}

describe('readOlderPublication', () => {
  it('keeps the last visit of someone who used the site before', () => {
    expect(readOlderPublication(older)).toEqual({
      version: 0,
      app: 'abc',
      items: [{ id: 'maths/a', type: 'course', title: 'A', revision: '2026-12-01' }],
    })
  })

  it('refuses anything else', () => {
    expect(readOlderPublication(null)).toBeUndefined()
    expect(readOlderPublication(12345678)).toBeUndefined()
    expect(readOlderPublication({ ...older, courses: 'no' })).toBeUndefined()
    expect(readOlderPublication({ ...older, courses: [{ id: 'a' }] })).toBeUndefined()
  })
})
