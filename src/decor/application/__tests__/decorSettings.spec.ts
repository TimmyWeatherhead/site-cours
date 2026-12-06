import { describe, expect, it } from 'vitest'
import { DECOR_SETTINGS, GOLDEN_RATIO } from '../decorSettings.ts'

describe('DECOR_SETTINGS', () => {
  it('grows the spiral by the golden ratio squared over one turn (Fibonacci spiral)', () => {
    expect(DECOR_SETTINGS.gears.growthPerTurn).toBeCloseTo(GOLDEN_RATIO ** 2)
  })

  it('gives the gears a number of teeth taken from the Fibonacci sequence', () => {
    const fibonacci = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]
    expect(fibonacci).toContain(DECOR_SETTINGS.gears.teeth)
  })

  it('keeps the travel of the gears inside their pitch curve', () => {
    expect(DECOR_SETTINGS.travel.start).toBeGreaterThan(0)
    expect(DECOR_SETTINGS.travel.end).toBeLessThan(1)
    expect(DECOR_SETTINGS.travel.start).toBeLessThan(DECOR_SETTINGS.travel.end)
  })
})
