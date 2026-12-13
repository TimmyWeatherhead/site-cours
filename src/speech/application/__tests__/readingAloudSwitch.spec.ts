import { afterEach, describe, expect, it } from 'vitest'
import {
  READING_ALOUD_ATTRIBUTE,
  readingAloudAllowed,
  withReadingAloudOff,
} from '../readingAloudSwitch.ts'

describe('withReadingAloudOff', () => {
  it('marks the page so that it offers no reading aloud', () => {
    expect(withReadingAloudOff('<html lang="fr"><body></body></html>')).toBe(
      '<html lang="fr" data-reading-aloud="off"><body></body></html>',
    )
  })
})

describe('readingAloudAllowed', () => {
  afterEach(() => document.documentElement.removeAttribute(READING_ALOUD_ATTRIBUTE))

  it('allows reading aloud unless the published page says otherwise', () => {
    expect(readingAloudAllowed()).toBe(true)
    document.documentElement.setAttribute(READING_ALOUD_ATTRIBUTE, 'off')
    expect(readingAloudAllowed()).toBe(false)
  })
})
