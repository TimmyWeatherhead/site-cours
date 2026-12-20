/**
 * The career guide written by the build (`careers.json`): the sectors, the
 * functions grouped by family and the posts of `metiers.md` with their course
 * ids, and for every published course what the roadmap needs (title, school
 * year, prerequisites, subject). The « Métiers » tab reads it alone.
 */
import type { Grade } from '../../reading/domain/grades.ts'
import type {
  CareerChoice,
  CareerFunction,
  CareerPost,
  CareerProfiles,
} from '../domain/careerProfiles.ts'
import {
  withDeclaredCourses,
  type DeclaredCareers,
  type UnknownCareer,
} from '../domain/careerMembership.ts'
import { careerRoadmap, type Roadmap, type RoadmapCourse } from '../domain/careerRoadmap.ts'
import type { RevisionSheet } from '../domain/careerSheets.ts'

export const CAREER_GUIDE_FILE = 'careers.json'
const SCHEMA_VERSION = 1

export interface CareerFamily {
  readonly name: string
  /** Sub-domain of the family the functions belong to, when the file gives one. */
  readonly subfamily?: string
  readonly functions: readonly CareerFunction[]
}

export interface CareerGuideDocument {
  readonly schemaVersion: number
  readonly grades: readonly Grade[]
  readonly subjects: readonly { readonly id: string; readonly name: string }[]
  readonly sectors: readonly CareerChoice[]
  /** The functions, by family, in the order of the file. */
  readonly families: readonly CareerFamily[]
  readonly posts: readonly CareerPost[]
  readonly courses: Readonly<Record<string, RoadmapCourse>>
  /** Tips and memos of every subject; missing from a guide built before them. */
  readonly sheets?: readonly RevisionSheet[]
}

export interface CareerGuideInput {
  readonly grades: readonly Grade[]
  readonly subjects: readonly { readonly id: string; readonly name: string }[]
  readonly courses: readonly (RoadmapCourse & { readonly id: string })[]
  /** Profiles with their course links as written. */
  readonly profiles: CareerProfiles
  /** Careers the courses declare in their own header. */
  readonly declared?: readonly DeclaredCareers[]
  readonly sheets?: readonly RevisionSheet[]
  /** Id of the published course a link of `metiers.md` leads to, if any. */
  readonly resolve: (href: string) => string | undefined
}

export function toCareerGuideDocument(input: CareerGuideInput): {
  document: CareerGuideDocument
  /** Links that lead to no published course, in the order of the file. */
  unresolved: string[]
  /** Careers declared by a course that `metiers.md` does not have. */
  unknownCareers: UnknownCareer[]
} {
  const unresolved: string[] = []
  const resolved = <T extends CareerChoice>(choice: T): T => ({
    ...choice,
    courses: choice.courses.flatMap((href) => {
      const id = input.resolve(href)
      if (id === undefined) unresolved.push(href)
      return id ?? []
    }),
  })
  const { profiles, unknown } = withDeclaredCourses(
    {
      sectors: input.profiles.sectors.map(resolved),
      functions: input.profiles.functions.map(resolved),
      posts: input.profiles.posts.map(resolved),
    },
    input.declared ?? [],
  )
  const { sectors, functions, posts } = profiles
  // One group per family and sub-domain, in the order they first appear in the file.
  const groupOf = (fn: CareerFunction) => JSON.stringify([fn.family, fn.subfamily ?? null])
  const families = [...new Map(functions.map((fn) => [groupOf(fn), fn])).values()].map((first) => ({
    name: first.family,
    ...(first.subfamily === undefined ? {} : { subfamily: first.subfamily }),
    functions: functions.filter((fn) => groupOf(fn) === groupOf(first)),
  }))
  const courses = Object.fromEntries(
    input.courses.map(({ id, ...course }) => [id, course] as const),
  )
  return {
    document: {
      schemaVersion: SCHEMA_VERSION,
      grades: input.grades,
      subjects: input.subjects,
      sectors,
      families,
      posts,
      courses,
      sheets: input.sheets ?? [],
    },
    unresolved,
    unknownCareers: unknown,
  }
}

export interface CareerSelection {
  readonly sector?: string
  readonly function: string
  readonly post: string
}

/** The roadmap of the choices named by id; undefined when the function or the post is unknown. */
export function roadmapFor(
  guide: CareerGuideDocument,
  selection: CareerSelection,
): Roadmap | undefined {
  const fn = guide.families
    .flatMap((family) => family.functions)
    .find((candidate) => candidate.id === selection.function)
  const post = guide.posts.find((candidate) => candidate.id === selection.post)
  if (fn === undefined || post === undefined) return undefined
  const sector = guide.sectors.find((candidate) => candidate.id === selection.sector)
  const target = guide.grades.find((grade) => grade.id === post.targetGrade)
  return careerRoadmap({
    choices: [...(sector === undefined ? [] : [sector]), fn, post],
    targetRank: target?.rank ?? null,
    courses: guide.courses,
  })
}
