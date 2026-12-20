/**
 * The careers a course declares itself, in its own header (asked by Timmy on
 * 2026-12-20): « metiers: [Maintenance, Qualité] ». A new course then joins
 * the roadmaps of these careers as soon as it is published, without touching
 * `metiers.md`, whose own course lines stay valid.
 */
import { slugify } from '../../catalog/domain/slug.ts'
import type { CareerChoice, CareerProfiles } from './careerProfiles.ts'

/** A published course and the names of sectors, functions or posts it declares. */
export interface DeclaredCareers {
  readonly courseId: string
  readonly careers: readonly string[]
}

export interface UnknownCareer {
  readonly courseId: string
  readonly name: string
}

/** The profiles, whose courses are ids, with each declared course added once at the end. */
export function withDeclaredCourses(
  profiles: CareerProfiles,
  declarations: readonly DeclaredCareers[],
): { profiles: CareerProfiles; unknown: UnknownCareer[] } {
  const known = new Set(
    [...profiles.sectors, ...profiles.functions, ...profiles.posts].map((choice) => choice.id),
  )
  const unknown: UnknownCareer[] = []
  const coursesByCareer = new Map<string, string[]>()
  for (const { courseId, careers } of declarations) {
    for (const name of careers) {
      const career = slugify(name)
      if (known.has(career)) {
        coursesByCareer.set(career, [...(coursesByCareer.get(career) ?? []), courseId])
      } else unknown.push({ courseId, name })
    }
  }
  const joined = <T extends CareerChoice>(choice: T): T => ({
    ...choice,
    courses: [...new Set([...choice.courses, ...(coursesByCareer.get(choice.id) ?? [])])],
  })
  return {
    profiles: {
      sectors: profiles.sectors.map(joined),
      functions: profiles.functions.map(joined),
      posts: profiles.posts.map(joined),
    },
    unknown,
  }
}
