/**
 * Which chapter is open on the page of a subject (use case N3): one at a time.
 * The visitor's own choice comes first, kept in the history entry of the page
 * so that coming back from a course finds it again; then the chapter of the
 * address (`#chapitre-python`), then the one of the course to take up again.
 * Without any, a phone shows the closed list and a computer the first chapter.
 */
import { isLesson } from '../../catalog/domain/pageKind.ts'

/** A chapter chosen, `null` when the visitor closed the open one, `undefined` before any choice. */
export type ChapterChoice = string | null | undefined

export interface ChapterWishes {
  readonly chosen: ChapterChoice
  readonly addressed: string | undefined
  readonly resumed: string | undefined
  /** The courses show beside the list: there is always a chapter open. */
  readonly beside: boolean
}

export function chapterToOpen(
  chapterIds: readonly string[],
  { chosen, addressed, resumed, beside }: ChapterWishes,
): string | undefined {
  const first = chapterIds.find(isLesson) ?? chapterIds[0]
  if (chosen === null) return beside ? first : undefined
  const wished = [chosen, addressed, resumed].find(
    (id) => id !== undefined && chapterIds.includes(id),
  )
  return wished ?? (beside ? first : undefined)
}

const HISTORY_KEY = 'openChapter'

/** The part of `window.history` used here, replaced in tests. */
export type PageHistory = Pick<History, 'state' | 'replaceState'>

export function readChapterChoice(history: PageHistory): ChapterChoice {
  const kept = (history.state as Record<string, unknown> | null)?.[HISTORY_KEY]
  return typeof kept === 'string' || kept === null ? kept : undefined
}

export function keepChapterChoice(history: PageHistory, choice: string | null): void {
  history.replaceState({ ...(history.state as object | null), [HISTORY_KEY]: choice }, '')
}
