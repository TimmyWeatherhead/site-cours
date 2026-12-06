/**
 * Reading time at a school year: a younger reader reads more slowly, and
 * every reader needs time to think about what is read (formulas, steps).
 * The paces and the margin are global settings of the site
 * (config/site.json, « reading »), written into reading.json by the build.
 */
import { findGrade, type GradeScale } from './grades.ts'

export interface ReadingSettings {
  /** Share of the reading time added to think: 0.5 adds half of it. */
  readonly reflectionMargin: number
  /** Pace of a reader without a school year, in words a minute. */
  readonly defaultWordsPerMinute: number
  /** Pace of each school year, by its name in the `classes` of the courses. */
  readonly wordsPerMinute: Readonly<Record<string, number>>
}

export function speedFor(
  grade: string | undefined,
  scale: GradeScale,
  settings: ReadingSettings,
): number {
  const wanted = grade === undefined ? undefined : findGrade(scale, grade)
  if (wanted !== undefined) {
    for (const [name, pace] of Object.entries(settings.wordsPerMinute)) {
      if (findGrade(scale, name)?.id === wanted.id) return pace
    }
  }
  return settings.defaultWordsPerMinute
}

/** @param words words of the course, code counted with its slowdown (readingTime.ts). */
export function readingMinutesFor(words: number, wordsPerMinute: number, margin: number): number {
  return Math.max(1, Math.round((words / wordsPerMinute) * (1 + margin)))
}
