import { describe, expect, it } from 'vitest'
import type { CareerProfiles } from '../careerProfiles.ts'
import { withDeclaredCourses } from '../careerMembership.ts'

const profiles: CareerProfiles = {
  sectors: [{ id: 'energie', name: 'Énergie', courses: [], upcoming: [] }],
  functions: [
    { id: 'qualite', name: 'Qualité', family: 'Industrie', courses: ['m/a'], upcoming: [] },
  ],
  posts: [{ id: 'ingenieur', name: 'Ingénieur', courses: [], upcoming: [] }],
}

describe('withDeclaredCourses', () => {
  it('adds a course to every career it declares: sector, function or post', () => {
    const { profiles: joined, unknown } = withDeclaredCourses(profiles, [
      { courseId: 'm/b', careers: ['Énergie', 'Qualité', 'Ingénieur'] },
    ])
    expect(joined.sectors[0]?.courses).toEqual(['m/b'])
    expect(joined.functions[0]?.courses).toEqual(['m/a', 'm/b'])
    expect(joined.posts[0]?.courses).toEqual(['m/b'])
    expect(unknown).toEqual([])
  })

  it('never repeats a course that metiers.md already names', () => {
    const { profiles: joined } = withDeclaredCourses(profiles, [
      { courseId: 'm/a', careers: ['qualité'] },
    ])
    expect(joined.functions[0]?.courses).toEqual(['m/a'])
  })

  it('reports a career that metiers.md does not have, and changes nothing', () => {
    const { profiles: joined, unknown } = withDeclaredCourses(profiles, [
      { courseId: 'm/b', careers: ['Astronaute'] },
    ])
    expect(joined).toEqual(profiles)
    expect(unknown).toEqual([{ courseId: 'm/b', name: 'Astronaute' }])
  })
})
