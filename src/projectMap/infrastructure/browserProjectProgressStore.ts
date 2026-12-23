/** The documents ticked as done, kept in the browser (`localStorage`) under their own key. */
import type { ProjectProgressStore } from '../application/ports/projectProgressStore.ts'
import {
  EMPTY_PROJECT_PROGRESS,
  parseProjectProgress,
  serializeProjectProgress,
} from '../domain/projectProgress.ts'

export const PROJECT_PROGRESS_KEY = 'site-cours.projet'

/** `storage` is read at each call: a browser that refuses it throws there. */
export function browserProjectProgressStore(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
): ProjectProgressStore {
  return {
    load() {
      try {
        return parseProjectProgress(storage().getItem(PROJECT_PROGRESS_KEY))
      } catch {
        // Private browsing: nothing is known yet.
        return EMPTY_PROJECT_PROGRESS
      }
    },
    save(progress) {
      try {
        storage().setItem(PROJECT_PROGRESS_KEY, serializeProjectProgress(progress))
      } catch {
        // Storage refused: the ticks last until the page closes.
      }
    },
  }
}
