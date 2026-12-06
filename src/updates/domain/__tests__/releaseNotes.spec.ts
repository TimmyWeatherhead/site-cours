import { describe, expect, it } from 'vitest'
import { changesBetween, type SiteVersion } from '../releaseNotes.ts'

const before: SiteVersion = {
  version: 'a',
  site: { commit: 's1', date: '2026-12-01T10:00:00Z' },
  courses: [
    { id: 'maths/fil-1/integrales', title: 'Intégrales', updatedAt: '2026-12-01', path: false },
    { id: 'maths/parcours/progression', title: 'Progression', updatedAt: '2026-12-01', path: true },
    { id: 'info/python/poo', title: 'Programmation objet', updatedAt: null, path: false },
  ],
}

describe('changesBetween', () => {
  it('finds nothing between two identical versions', () => {
    expect(changesBetween(before, before)).toEqual({ courses: [], site: false, count: 0 })
  })

  it('lists the new courses, then the courses updated, then says if the site changed', () => {
    const after: SiteVersion = {
      version: 'b',
      site: { commit: 's2', date: '2026-12-06T10:00:00Z' },
      courses: [
        { id: 'maths/fil-1/integrales', title: 'Intégrales', updatedAt: '2026-12-06', path: false },
        {
          id: 'maths/parcours/progression',
          title: 'Progression',
          updatedAt: '2026-12-01',
          path: true,
        },
        { id: 'info/python/poo', title: 'Programmation objet', updatedAt: null, path: false },
        { id: 'physique/meca/forces', title: 'Les forces', updatedAt: '2026-12-06', path: false },
      ],
    }
    expect(changesBetween(before, after)).toEqual({
      courses: [
        { id: 'physique/meca/forces', title: 'Les forces', path: false, change: 'added' },
        { id: 'maths/fil-1/integrales', title: 'Intégrales', path: false, change: 'updated' },
      ],
      site: true,
      count: 3,
    })
  })

  it('counts a path changed like a course, flagged as a path', () => {
    const after: SiteVersion = {
      ...before,
      version: 'c',
      courses: before.courses.map((course) =>
        course.path ? { ...course, updatedAt: '2026-12-06' } : course,
      ),
    }
    expect(changesBetween(before, after).courses).toEqual([
      { id: 'maths/parcours/progression', title: 'Progression', path: true, change: 'updated' },
    ])
  })
})
