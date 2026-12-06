/**
 * The pitch spiral (proposal 1 of the maintenance page): each note is a point
 * of a logarithmic spiral. Its angle is its name (C at the top, 30° per
 * semitone, clockwise on screen; the lowest note is a C) and its distance to the centre doubles at
 * each octave, as its frequency does: r = r₀ · 2^(n/12).
 */
export interface SpiralShape {
  readonly lowestMidi: number
  readonly highestMidi: number
  readonly notesPerOctave: number
}

export interface SpiralPoint {
  readonly x: number
  readonly y: number
  /** Angle in radians, screen axes (y downwards). */
  readonly angle: number
  readonly radius: number
}

/** @param outerRadius distance to the centre of the highest note. */
export function spiralPoint(midi: number, shape: SpiralShape, outerRadius: number): SpiralPoint {
  const { lowestMidi, highestMidi, notesPerOctave } = shape
  const step = (((midi - lowestMidi) % notesPerOctave) + notesPerOctave) % notesPerOctave
  const angle = (step / notesPerOctave) * 2 * Math.PI - Math.PI / 2
  const radius = outerRadius * 2 ** ((midi - highestMidi) / notesPerOctave)
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), angle, radius }
}
