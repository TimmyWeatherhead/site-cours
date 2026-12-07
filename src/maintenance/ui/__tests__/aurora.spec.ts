import { describe, expect, it } from 'vitest'
import { AURORA_BANDS, auroraCrest } from '../aurora.ts'

describe('auroraCrest', () => {
  it('keeps every band of the aurora inside the page, whatever the time', () => {
    for (let band = 0; band < AURORA_BANDS; band++)
      for (const time of [0, 7.3, 120, 3600])
        for (const u of [0, 0.25, 0.5, 1]) {
          const crest = auroraCrest(band, u, time)
          expect(crest).toBeGreaterThan(0)
          expect(crest).toBeLessThan(1)
        }
  })

  it('moves slowly: the crest shifts by less than 2 % of the height in a second', () => {
    for (let band = 0; band < AURORA_BANDS; band++)
      expect(Math.abs(auroraCrest(band, 0.4, 11) - auroraCrest(band, 0.4, 10))).toBeLessThan(0.02)
  })

  it('draws the bands one under the other', () => {
    const middles = Array.from({ length: AURORA_BANDS }, (_, band) => auroraCrest(band, 0.5, 0))
    expect([...middles].sort((a, b) => a - b)).toEqual(middles)
  })
})
