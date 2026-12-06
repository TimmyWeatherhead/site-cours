import { describe, expect, it } from 'vitest'
import { genderFromPitch, harmonicity, medianPitch, type PitchBands } from '../pitch.ts'

const RATE = 16_000
const tone = (hz: number, seconds = 1) =>
  Float32Array.from(
    { length: RATE * seconds },
    (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE),
  )

const BANDS: PitchBands = { lowestHz: 60, highestHz: 400, maleBelowHz: 155, femaleAboveHz: 175 }

describe('medianPitch', () => {
  it('finds the pitch of a low voice', () => {
    expect(medianPitch(tone(110), RATE, BANDS)).toBeCloseTo(110, -1)
  })

  it('finds the pitch of a high voice', () => {
    expect(medianPitch(tone(220), RATE, BANDS)).toBeCloseTo(220, -1)
  })

  it('finds nothing in silence', () => {
    expect(medianPitch(new Float32Array(RATE), RATE, BANDS)).toBeUndefined()
  })
})

describe('genderFromPitch', () => {
  it('calls a low voice a man, a high voice a woman, and anything between another voice', () => {
    expect(genderFromPitch(110, BANDS)).toBe('homme')
    expect(genderFromPitch(210, BANDS)).toBe('femme')
    expect(genderFromPitch(165, BANDS)).toBe('autre')
    expect(genderFromPitch(undefined, BANDS)).toBe('autre')
  })
})

describe('harmonicity', () => {
  it('finds a pure tone clearer than the same tone with breath in it', () => {
    let seed = 1
    const noise = () => {
      seed = (seed * 16_807) % 2_147_483_647
      return seed / 2_147_483_647 - 0.5
    }
    const pure = tone(110)
    const husky = pure.map((value) => value + 0.4 * noise())
    const clear = harmonicity(pure, RATE, BANDS) ?? 0
    const rough = harmonicity(husky, RATE, BANDS) ?? 0
    expect(clear).toBeGreaterThan(rough)
    expect(rough).toBeGreaterThan(0)
  })

  it('finds nothing in silence', () => {
    expect(harmonicity(new Float32Array(RATE), RATE, BANDS)).toBeUndefined()
  })
})
