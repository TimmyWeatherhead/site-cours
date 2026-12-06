/**
 * Before the visitor presses « Écouter », the spiral still follows the score,
 * without sound: the notes that would have been struck in the last `trail`
 * seconds, at time `time` of a score playing in a loop.
 */
import type { Note } from '../domain/score.ts'
import type { HeardNote } from './musicPlayer.ts'

/** @param length duration of one round of the score, in seconds. */
export function silentNotes(
  notes: readonly Note[],
  length: number,
  time: number,
  trail: number,
): HeardNote[] {
  if (notes.length === 0 || length <= 0) return []
  const heard: HeardNote[] = []
  const firstRound = Math.floor((time - trail) / length)
  for (let round = Math.max(firstRound, 0); round * length <= time; round++) {
    for (const note of notes) {
      const age = time - (round * length + note.start)
      if (age >= 0 && age < trail) heard.push({ midi: note.midi, bar: note.bar, age })
    }
  }
  return heard
}
