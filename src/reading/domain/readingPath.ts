/**
 * Path to a course from the school year of the reader (reading levels,
 * proposal C): the courses to read before it, found by following the
 * prerequisites back, from the year of the reader up to the year before the
 * course. Easiest first; for one year, the deepest prerequisite first.
 */

export interface GuideCourse {
  readonly title: string
  /** Rank of the school year of the course, null when it has none. */
  readonly gradeRank: number | null
  /** Ids of the courses written after « Vient de ». */
  readonly prerequisites: readonly string[]
  readonly minutes: number
}

export interface PathStep {
  readonly id: string
  readonly title: string
  readonly minutes: number
}

export interface ReadingPath {
  readonly steps: readonly PathStep[]
  /** Reading time of all the steps. */
  readonly minutes: number
}

export function readingPath(
  courseId: string,
  courses: Readonly<Record<string, GuideCourse>>,
  readerRank: number,
): ReadingPath {
  const target = courses[courseId]
  if (target?.gradeRank === null || target === undefined || readerRank >= target.gradeRank) {
    return { steps: [], minutes: 0 }
  }
  const courseRank = target.gradeRank
  const depthById = new Map<string, number>()
  let layer = [...target.prerequisites]
  for (let depth = 1; layer.length > 0; depth++) {
    const next: string[] = []
    for (const id of layer) {
      const course = courses[id]
      if (id === courseId || depthById.has(id) || course === undefined) continue
      depthById.set(id, depth)
      next.push(...course.prerequisites)
    }
    layer = next
  }
  const steps = [...depthById]
    .flatMap(([id, depth]) => {
      const course = courses[id]
      const rank = course?.gradeRank ?? null
      if (course === undefined || rank === null || rank < readerRank || rank >= courseRank)
        return []
      return [{ id, depth, rank, step: { id, title: course.title, minutes: course.minutes } }]
    })
    .sort((a, b) => a.rank - b.rank || b.depth - a.depth)
    .map(({ step }) => step)
  return { steps, minutes: steps.reduce((total, step) => total + step.minutes, 0) }
}
