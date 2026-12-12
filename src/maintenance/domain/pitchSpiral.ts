/**
 * The music spiral of the maintenance page: a golden spiral, the snail of
 * Fibonacci, whose distance to the centre is multiplied by φ at each quarter
 * turn. Each note is a point of it: the higher the note, the further along
 * the spiral, from the lowest note near the centre to the highest one at
 * `outerRadius`. A note out of the drawn octaves is moved by whole octaves
 * into them. Angles are in screen axes (y downwards): the spiral turns
 * clockwise as the notes go up, and the whole of it can be turned.
 */
export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2
const NOTES_PER_OCTAVE = 12

export interface SpiralShape {
  readonly lowestMidi: number
  readonly highestMidi: number
  /** Quarter turns from the lowest note to the highest one. */
  readonly quarterTurns: number
}

export interface SpiralPoint {
  readonly x: number
  readonly y: number
  /** Angle in radians, screen axes (y downwards). */
  readonly angle: number
  readonly radius: number
}

/**
 * @param midi a note, or any height between two notes (to draw the spiral itself).
 * @param turn angle by which the whole spiral is turned, in radians.
 */
export function spiralPoint(
  midi: number,
  shape: SpiralShape,
  outerRadius: number,
  turn = 0,
): SpiralPoint {
  const { lowestMidi, highestMidi, quarterTurns } = shape
  const share = (foldIntoRange(midi, shape) - lowestMidi) / (highestMidi - lowestMidi)
  return spiralAt(share * quarterTurns, shape, outerRadius, turn)
}

/**
 * The point of the spiral after `quarters` quarter turns from the lowest
 * note; negative values draw the snail inside it, towards the centre.
 */
export function spiralAt(
  quarters: number,
  { quarterTurns }: SpiralShape,
  outerRadius: number,
  turn = 0,
): SpiralPoint {
  const angle = quarters * (Math.PI / 2) - Math.PI / 2 + turn
  const radius = outerRadius * GOLDEN_RATIO ** (quarters - quarterTurns)
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), angle, radius }
}

function foldIntoRange(midi: number, { lowestMidi, highestMidi }: SpiralShape): number {
  let folded = midi
  while (folded < lowestMidi) folded += NOTES_PER_OCTAVE
  while (folded > highestMidi) folded -= NOTES_PER_OCTAVE
  return folded
}
