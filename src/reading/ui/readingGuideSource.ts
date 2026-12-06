/**
 * How the course page gets the reading guide: the composition root (main.ts)
 * provides the HTTP adapter. Without one (tests of other pages), there are no
 * reading levels and courses are read at their own level.
 */
import { inject, type InjectionKey } from 'vue'
import type { ReadingGuideSource } from '../application/ports/readingGuideSource.ts'

export const readingGuideSourceKey: InjectionKey<ReadingGuideSource> = Symbol('readingGuideSource')

export function useReadingGuideSource(): ReadingGuideSource | undefined {
  return inject(readingGuideSourceKey, undefined)
}
