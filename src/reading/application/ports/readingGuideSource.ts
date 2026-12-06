/**
 * Port: where the site reads the reading guide written by the build
 * (reading.json). A loading failure is thrown; the course page then simply
 * shows the course at its own level.
 */
import type { ReadingGuideDocument } from '../readingGuide.ts'

export interface ReadingGuideSource {
  loadReadingGuide(): Promise<ReadingGuideDocument>
}
