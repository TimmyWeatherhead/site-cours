/**
 * The pitch of a voice, measured on a sample it read, so that the gender
 * written in the registry (config/voices.json) is checked, not trusted: a
 * reader of LibriVox audiobooks has a number, not a name. The pitch of each
 * voiced stretch is found by autocorrelation; the median of them is kept.
 */
import type { VoiceGender } from './voice.ts'

export interface PitchBands {
  /** Lowest and highest pitch looked for, in hertz. */
  readonly lowestHz: number
  readonly highestHz: number
  /** Below: a man's voice; above femaleAboveHz: a woman's; between: another voice. */
  readonly maleBelowHz: number
  readonly femaleAboveHz: number
}

/** Length of a stretch of sound, in seconds. */
const FRAME_SECONDS = 0.04
/** A stretch quieter than this share of the loudest one is silence. */
const SILENCE_SHARE = 0.1
/** Below this correlation, a stretch has no clear pitch (a consonant, a breath). */
const VOICED_CORRELATION = 0.5

export function medianPitch(
  samples: Float32Array,
  sampleRate: number,
  bands: PitchBands,
): number | undefined {
  const size = Math.round(sampleRate * FRAME_SECONDS)
  const frames: Float32Array[] = []
  for (let start = 0; start + size <= samples.length; start += size)
    frames.push(samples.subarray(start, start + size))
  const energy = (frame: Float32Array) => frame.reduce((sum, value) => sum + value * value, 0)
  const loudest = Math.max(0, ...frames.map(energy))
  if (loudest === 0) return undefined
  const shortestLag = Math.floor(sampleRate / bands.highestHz)
  const longestLag = Math.ceil(sampleRate / bands.lowestHz)
  const pitches: number[] = []
  for (const frame of frames) {
    const power = energy(frame)
    if (power < loudest * SILENCE_SHARE) continue
    let bestLag = 0
    let best = 0
    for (let lag = shortestLag; lag <= Math.min(longestLag, size - 1); lag++) {
      let sum = 0
      for (let i = 0; i + lag < size; i++) sum += (frame[i] ?? 0) * (frame[i + lag] ?? 0)
      const correlation = sum / power
      if (correlation > best) {
        best = correlation
        bestLag = lag
      }
    }
    if (best >= VOICED_CORRELATION && bestLag > 0) pitches.push(sampleRate / bestLag)
  }
  if (pitches.length === 0) return undefined
  pitches.sort((a, b) => a - b)
  return pitches[Math.floor(pitches.length / 2)]
}

export function genderFromPitch(hertz: number | undefined, bands: PitchBands): VoiceGender {
  if (hertz === undefined) return 'autre'
  if (hertz < bands.maleBelowHz) return 'homme'
  if (hertz > bands.femaleAboveHz) return 'femme'
  return 'autre'
}
