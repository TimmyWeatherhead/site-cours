/**
 * The rules of the maintenance page, in one place. The page is turned on by
 * the field `maintenance` of config/site.json (see src/config/siteConfig.ts).
 *
 * - The pitch spiral: the notes drawn go from `LOWEST_MIDI` to `HIGHEST_MIDI`
 *   (from C2 to C6), which covers every score of scores.json.
 */
export const LOWEST_MIDI = 48
export const HIGHEST_MIDI = 84

/** The sound of a note: a triangle wave and its octave, struck then fading like a plucked string. */
export const SOUND = {
  /** Seconds between « Écouter » and the first note, so that it is not cut. */
  lead: 0.1,
  attack: 0.01,
  release: 1.6,
  peak: 0.16,
  overtoneShare: 0.25,
  /** Seconds ahead at which the next round of the score is scheduled. */
  lookAhead: 1,
  /** Gain treated as silence at the end of the fade (an exponential ramp cannot reach 0). */
  silence: 0.0001,
} as const

/** Seconds during which a played note stays drawn on the spiral. */
export const TRAIL_SECONDS = 8

/** Names of the notes around the spiral, from C, in French. */
export const PITCH_NAMES: readonly string[] = [
  'do',
  'do♯',
  'ré',
  'mi♭',
  'mi',
  'fa',
  'fa♯',
  'sol',
  'la♭',
  'la',
  'si♭',
  'si',
]

/** Number of course motifs (curves, vectors, code…) floating behind the page. */
export const MOTIF_COUNT = 14
