import { describe, expect, it } from 'vitest'
import { contactProgress, freeMargins, scrollProgress } from '../marginDecor.ts'

describe('scrollProgress', () => {
  it('goes from 0 at the top of the page to 1 at the bottom', () => {
    expect(scrollProgress({ scrollTop: 0, scrollHeight: 3000, viewportHeight: 1000 })).toBe(0)
    expect(scrollProgress({ scrollTop: 1000, scrollHeight: 3000, viewportHeight: 1000 })).toBe(0.5)
    expect(scrollProgress({ scrollTop: 2000, scrollHeight: 3000, viewportHeight: 1000 })).toBe(1)
  })

  it('stays at 0 on a page shorter than the window', () => {
    expect(scrollProgress({ scrollTop: 0, scrollHeight: 800, viewportHeight: 1000 })).toBe(0)
  })

  it('stays between 0 and 1 when the page bounces past its ends', () => {
    expect(scrollProgress({ scrollTop: -40, scrollHeight: 3000, viewportHeight: 1000 })).toBe(0)
    expect(scrollProgress({ scrollTop: 2100, scrollHeight: 3000, viewportHeight: 1000 })).toBe(1)
  })
})

describe('contactProgress', () => {
  it('goes through the chosen number of turns from the top to the bottom of the page', () => {
    const travel = { start: 0.1, turns: 2 }
    expect(contactProgress(0, travel)).toBeCloseTo(0.1)
    expect(contactProgress(0.5, travel)).toBeCloseTo(1.1)
    expect(contactProgress(1, travel)).toBeCloseTo(2.1)
  })
})

describe('freeMargins', () => {
  const viewportWidth = 2000
  const minimumWidth = 240

  it('opens both margins when the column leaves room on each side', () => {
    expect(
      freeMargins(
        { viewportWidth, contentStart: 0, column: { left: 480, right: 1520 } },
        minimumWidth,
      ),
    ).toEqual({
      left: { start: 0, width: 480 },
      right: { start: 1520, width: 480 },
    })
  })

  it('starts the left margin after the side bar, and drops it when too narrow', () => {
    expect(
      freeMargins(
        { viewportWidth, contentStart: 300, column: { left: 480, right: 1520 } },
        minimumWidth,
      ),
    ).toEqual({ left: undefined, right: { start: 1520, width: 480 } })
  })

  it('opens no margin on a narrow screen', () => {
    expect(
      freeMargins(
        { viewportWidth: 390, contentStart: 0, column: { left: 0, right: 390 } },
        minimumWidth,
      ),
    ).toEqual({ left: undefined, right: undefined })
  })
})
