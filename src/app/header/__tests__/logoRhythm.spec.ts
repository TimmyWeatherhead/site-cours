import { describe, expect, it } from 'vitest'
import { approach, fibonacciUpTo, LOGO_HOLDS_MS, logoProgressAt } from '../logoRhythm.ts'

describe('logo rhythm', () => {
  it('follows the Fibonacci sequence in seconds, from 1 to 144', () => {
    expect(fibonacciUpTo(55)).toEqual([1, 1, 2, 3, 5, 8, 13, 21, 34, 55])
    const seconds = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144]
    expect(LOGO_HOLDS_MS).toEqual(seconds.map((s) => s * 1000))
    expect(LOGO_HOLDS_MS.length % 2, `an even count ends on the cube`).toBe(0)
  })

  it('holds each shape for the next number of the sequence, then changes', () => {
    const holds = [1000, 1000, 2000, 3000]
    const change = 600
    expect(logoProgressAt(0, holds, change), `cube at first`).toBe(0)
    expect(logoProgressAt(999, holds, change), `still the cube after 1 s`).toBe(0)
    expect(logoProgressAt(1300, holds, change), `changing`).toBeGreaterThan(0)
    expect(logoProgressAt(1600, holds, change), `sphere`).toBe(1)
    expect(logoProgressAt(2599, holds, change), `sphere held 1 s`).toBe(1)
    expect(logoProgressAt(3200, holds, change), `cube again`).toBe(0)
    expect(logoProgressAt(5199, holds, change), `cube held 2 s`).toBe(0)
    expect(logoProgressAt(5800, holds, change), `sphere for 3 s`).toBe(1)
    expect(logoProgressAt(8799, holds, change), `sphere held 3 s`).toBe(1)
  })

  it('starts the sequence again once it reaches the end, on the cube', () => {
    const holds = [1000, 1000]
    const loop = 2 * (1000 + 600)
    expect(logoProgressAt(loop, holds, 600)).toBe(0)
    expect(logoProgressAt(loop + 1600, holds, 600)).toBe(1)
  })

  it('moves a value toward its target by a step, without going past it', () => {
    expect(approach(0, 1, 0.25)).toBe(0.25)
    expect(approach(1, 0, 0.25)).toBe(0.75)
    expect(approach(0.9, 1, 0.25)).toBe(1)
    expect(approach(0.5, 0.5, 0.25)).toBe(0.5)
  })
})
