/**
 * The rules of the maintenance page, in one place. The page is turned on by
 * the field `maintenance` of config/site.json (see src/config/siteConfig.ts).
 *
 * - The pitch spiral: the notes drawn go from `LOWEST_MIDI` to `HIGHEST_MIDI`
 *   (from C3 to C6, three octaves); a lower or higher note of a score is
 *   moved by octaves into them (domain/pitchSpiral.ts).
 */
export const LOWEST_MIDI = 48
export const HIGHEST_MIDI = 84

/** Number of pieces offered in the menu (scores.json). */
export const MUSIC_COUNT = 15

/** The composers played in turn by default, in this order (scores.json, « rotation »). */
export const ROTATION_COMPOSERS: readonly string[] = ['Bach', 'Satie', 'Debussy']

/**
 * The sound of a note: a triangle wave and its octave, struck then fading like
 * a piano string; it fades over its written length, then over `release`.
 */
export const SOUND = {
  /** Seconds between « Écouter » and the first note, so that it is not cut. */
  lead: 0.1,
  attack: 0.01,
  release: 0.5,
  /** Low enough for chords of four notes and a held bass. */
  peak: 0.07,
  overtoneShare: 0.25,
  /** Seconds of the score scheduled ahead of the sound card's clock. */
  lookAhead: 1,
  /** Seconds of silence between two pieces. */
  pieceGap: 2,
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

/**
 * The aurora behind the whole page: soft bands of light that undulate
 * slowly (ui/aurora.ts). Heights are shares of the page height, speeds are
 * in radians per second, `opacity` is the brightest point of a band.
 */
export const AURORA = {
  bands: 4,
  firstCrest: 0.3,
  spacing: 0.13,
  amplitude: 0.06,
  thickness: 0.32,
  speed: 0.07,
  opacity: 0.14,
} as const
