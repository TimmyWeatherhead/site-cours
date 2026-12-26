/**
 * Adapter: reads `exercises.json` over HTTP, from the content folder of the
 * site. Loaded once and kept; after a failure the next call tries again. Like
 * the other content files, it is asked again of the server at each visit
 * (`no-cache`), so a new publication shows at once.
 */
import { EXERCISE_INDEX_FILE, type ExerciseIndexDocument } from '../application/exerciseIndex.ts'
import type { ExerciseIndexSource } from '../application/ports/exerciseIndexSource.ts'

/**
 * @param contentUrl address of the content folder, ending with `/`.
 * @param fetchJson `fetch`, replaced in tests.
 */
export function createHttpExerciseIndexSource(
  contentUrl: string,
  fetchJson: (url: string) => Promise<Response> = (url) => fetch(url, { cache: 'no-cache' }),
): ExerciseIndexSource {
  let index: Promise<ExerciseIndexDocument> | undefined

  async function load(): Promise<ExerciseIndexDocument> {
    const url = contentUrl + EXERCISE_INDEX_FILE
    const response = await fetchJson(url)
    if (!response.ok) throw new Error(`${url} : ${response.status} ${response.statusText}`)
    return (await response.json()) as ExerciseIndexDocument
  }

  return {
    loadExerciseIndex() {
      index ??= load().catch((error: unknown) => {
        index = undefined
        throw error
      })
      return index
    },
  }
}
