/**
 * The voice and the speed chosen by the reader, kept in the browser
 * (localStorage) and never sent. A voice no longer in the registry, or a
 * speed no longer offered, falls back on the first voice and the natural pace.
 */
import type { Voice } from '../domain/voice.ts'

export const LISTENING_STORAGE_KEY = 'site-cours.lecture'
export type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>

export interface ListeningChoice {
  readonly voice: Voice
  readonly speed: number
}

const NATURAL_PACE = 1

export function readListeningChoice(
  storage: PreferenceStorage,
  voices: readonly Voice[],
  speeds: readonly number[],
): ListeningChoice | undefined {
  const first = voices[0]
  if (!first) return undefined
  let saved: { voice?: unknown; speed?: unknown } = {}
  try {
    const parsed: unknown = JSON.parse(storage.getItem(LISTENING_STORAGE_KEY) ?? '{}')
    if (typeof parsed === 'object' && parsed !== null) saved = parsed
  } catch {
    // A damaged save: the defaults apply.
  }
  return {
    voice: voices.find((voice) => voice.id === saved.voice) ?? first,
    speed: speeds.find((speed) => speed === saved.speed) ?? NATURAL_PACE,
  }
}

export function saveListeningChoice(storage: PreferenceStorage, choice: ListeningChoice): void {
  try {
    storage.setItem(
      LISTENING_STORAGE_KEY,
      JSON.stringify({ voice: choice.voice.id, speed: choice.speed }),
    )
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
}
