import { describe, expect, it } from 'vitest'
import { shouldTuckHeader } from '../headerTucking.ts'

const narrow = { wide: false, headerHeight: 100, tucked: false }

describe('shouldTuckHeader', () => {
  it('tucks the header away when the reader scrolls down past it', () => {
    expect(shouldTuckHeader({ ...narrow, previousY: 300, y: 340 })).toBe(true)
  })

  it('brings it back as soon as the reader scrolls up', () => {
    expect(shouldTuckHeader({ ...narrow, tucked: true, previousY: 340, y: 330 })).toBe(false)
  })

  it('keeps it while the top of the page is still under it', () => {
    expect(shouldTuckHeader({ ...narrow, previousY: 20, y: 90 })).toBe(false)
  })

  it('ignores tiny moves, so a trembling finger does not make it blink', () => {
    expect(shouldTuckHeader({ ...narrow, previousY: 300, y: 303 })).toBe(false)
    expect(shouldTuckHeader({ ...narrow, tucked: true, previousY: 303, y: 300 })).toBe(true)
  })

  it('never tucks it on a wide screen', () => {
    expect(shouldTuckHeader({ ...narrow, wide: true, previousY: 300, y: 900 })).toBe(false)
  })
})
