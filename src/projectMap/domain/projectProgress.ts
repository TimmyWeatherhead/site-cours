/**
 * The documents the visitor has ticked as done, for each kind of project.
 * There is no account and no server: they live in the browser only, as the
 * favorites do. Pure rules here; keeping them is the job of a ProgressStore.
 */

/** Raised when the saved format changes: an older save is then read as empty. */
export const PROJECT_PROGRESS_VERSION = 1

/** Documents done, by project type (`GENERAL_PROJECT` for the general map). */
export type ProjectProgress = Readonly<Record<string, readonly string[]>>

export const GENERAL_PROJECT = 'general'

export const EMPTY_PROJECT_PROGRESS: ProjectProgress = {}

export function documentsDone(progress: ProjectProgress, project: string): readonly string[] {
  return progress[project] ?? []
}

/** Ticks a document, or takes the tick back. */
export function toggleDone(
  progress: ProjectProgress,
  project: string,
  document: string,
): ProjectProgress {
  const done = documentsDone(progress, project)
  return {
    ...progress,
    [project]: done.includes(document) ? done.filter((id) => id !== document) : [...done, document],
  }
}

/** Forgets the ticks of one kind of project, and keeps the others. */
export function clearDone(progress: ProjectProgress, project: string): ProjectProgress {
  return Object.fromEntries(Object.entries(progress).filter(([id]) => id !== project))
}

export function serializeProjectProgress(progress: ProjectProgress): string {
  return JSON.stringify({ version: PROJECT_PROGRESS_VERSION, done: progress })
}

/** Reads a save; nothing saved, a damaged save or another version give no tick. */
export function parseProjectProgress(text: string | null): ProjectProgress {
  if (text === null) return EMPTY_PROJECT_PROGRESS
  let saved: unknown
  try {
    saved = JSON.parse(text)
  } catch {
    return EMPTY_PROJECT_PROGRESS
  }
  if (!isRecord(saved) || saved.version !== PROJECT_PROGRESS_VERSION || !isRecord(saved.done)) {
    return EMPTY_PROJECT_PROGRESS
  }
  return Object.fromEntries(
    Object.entries(saved.done).flatMap(([project, documents]) =>
      Array.isArray(documents)
        ? [[project, [...new Set(documents.filter((id) => typeof id === 'string'))]]]
        : [],
    ),
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
