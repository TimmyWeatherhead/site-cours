import { describe, expect, it, vi } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { readSpokenWords } from '../../domain/spokenWords.ts'
import { followDistance, isScrollKey, onManualScroll } from '../followReading.ts'

const { follow } = readSpokenWords(wordsJson).words

describe('followDistance', () => {
  it('brings the sentence heard to three quarters of the screen, counted from the bottom', () => {
    // Screen of 800 px: the place is 200 px from the top.
    expect(followDistance(600, 800, follow)).toBe(400)
    expect(followDistance(-100, 800, follow)).toBe(-300)
  })

  it('leaves the page still while the sentence is close to its place', () => {
    expect(followDistance(230, 800, follow)).toBe(0)
  })
})

describe('isScrollKey', () => {
  it('knows the keys that scroll the page', () => {
    expect(isScrollKey('PageDown', { localName: 'body' }, follow)).toBe(true)
    expect(isScrollKey('a', { localName: 'body' }, follow)).toBe(false)
  })

  it('leaves out typing in a field, and space on a button', () => {
    expect(isScrollKey('ArrowDown', { localName: 'select' }, follow)).toBe(false)
    expect(isScrollKey(' ', { localName: 'button' }, follow)).toBe(false)
    expect(isScrollKey(' ', { localName: 'div', isContentEditable: true }, follow)).toBe(false)
  })
})

describe('onManualScroll', () => {
  it('pauses on the wheel, a finger or a scrolling key, and stops listening when asked', () => {
    const pause = vi.fn<() => void>()
    const stop = onManualScroll(follow, pause)
    window.dispatchEvent(new WheelEvent('wheel'))
    window.dispatchEvent(new Event('touchmove'))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }))
    expect(pause).toHaveBeenCalledTimes(3)
    stop()
    window.dispatchEvent(new WheelEvent('wheel'))
    expect(pause).toHaveBeenCalledTimes(3)
  })
})
