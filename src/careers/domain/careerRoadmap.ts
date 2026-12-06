/**
 * The courses a career needs (page « Métiers », roadmap and layered graph):
 * the essential courses of the chosen sector, function and post, then every
 * course to read before them, followed back through « Vient de ».
 *
 * A post may expect no more than a school year (`classe visée`): an essential
 * course of a later year is replaced by its prerequisites of that year or
 * before, as many years down as needed. A course without year is kept as is.
 */

export interface RoadmapCourse {
  readonly title: string
  /** Rank of the school year of the course, null when it has none. */
  readonly gradeRank: number | null
  /** Ids of the courses to read before. */
  readonly prerequisites: readonly string[]
  /** Id of the subject, to tell the fields apart. */
  readonly subject: string
}

export interface RoadmapStep extends RoadmapCourse {
  readonly id: string
  /** Named by the sector, the function or the post, not only read before. */
  readonly essential: boolean
}

export interface Roadmap {
  /** Easiest first: by school year (courses without year last), prerequisites first. */
  readonly steps: readonly RoadmapStep[]
  /** [prerequisite, course] pairs between the steps, in the order of the steps. */
  readonly edges: readonly (readonly [string, string])[]
  /** Names of the courses not written yet, without repeats. */
  readonly upcoming: readonly string[]
}

export interface RoadmapInput {
  /** The sector, the function and the post chosen: their course ids and upcoming names. */
  readonly choices: readonly { courses: readonly string[]; upcoming: readonly string[] }[]
  /** Rank of the highest school year of the post, null when it sets none. */
  readonly targetRank: number | null
  readonly courses: Readonly<Record<string, RoadmapCourse>>
}

export function careerRoadmap({ choices, targetRank, courses }: RoadmapInput): Roadmap {
  const withinReach = (id: string, seen: Set<string>): string[] => {
    const course = courses[id]
    if (course === undefined || seen.has(id)) return []
    seen.add(id)
    if (targetRank === null || course.gradeRank === null || course.gradeRank <= targetRank) {
      return [id]
    }
    return course.prerequisites.flatMap((before) => withinReach(before, seen))
  }
  const essentials = new Set(
    choices.flatMap((choice) => choice.courses).flatMap((id) => withinReach(id, new Set())),
  )

  const included = new Set<string>()
  const visit = (id: string) => {
    const course = courses[id]
    if (course === undefined || included.has(id)) return
    included.add(id)
    course.prerequisites.forEach(visit)
  }
  essentials.forEach(visit)

  const depths = new Map<string, number>()
  const depth = (id: string, path: Set<string>): number => {
    const known = depths.get(id)
    if (known !== undefined) return known
    if (path.has(id)) return 0
    path.add(id)
    const before = (courses[id]?.prerequisites ?? []).filter((other) => included.has(other))
    const value =
      before.length === 0 ? 0 : 1 + Math.max(...before.map((other) => depth(other, path)))
    path.delete(id)
    depths.set(id, value)
    return value
  }
  const order = [...included]
  const rankOf = (id: string) => courses[id]?.gradeRank ?? Number.POSITIVE_INFINITY
  const steps = order
    .map((id, position) => ({ id, position, depth: depth(id, new Set()) }))
    .sort((a, b) => rankOf(a.id) - rankOf(b.id) || a.depth - b.depth || a.position - b.position)
    .flatMap(({ id }) => {
      const course = courses[id]
      return course === undefined ? [] : [{ id, ...course, essential: essentials.has(id) }]
    })
  const edges = steps.flatMap((step) =>
    step.prerequisites
      .filter((before) => included.has(before))
      .map((before) => [before, step.id] as const),
  )
  const upcoming = [...new Set(choices.flatMap((choice) => choice.upcoming))]
  return { steps, edges, upcoming }
}
