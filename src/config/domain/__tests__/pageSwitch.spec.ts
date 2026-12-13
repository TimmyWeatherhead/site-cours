import { afterEach, describe, expect, it } from 'vitest'
import { isSwitchedOff, switchOff } from '../pageSwitch.ts'

const ATTRIBUTE = 'data-feature'

describe('switchOff', () => {
  it('marks the html tag of the page with the switch turned off', () => {
    expect(switchOff('<!doctype html><html lang="fr"><head></head></html>', ATTRIBUTE)).toBe(
      '<!doctype html><html lang="fr" data-feature="off"><head></head></html>',
    )
  })

  it('marks a page only once', () => {
    const marked = switchOff('<html><body></body></html>', ATTRIBUTE)
    expect(switchOff(marked, ATTRIBUTE)).toBe(marked)
  })

  it('keeps the marks of other switches', () => {
    const marked = switchOff(switchOff('<html>', 'data-other'), ATTRIBUTE)
    expect(marked).toBe('<html data-other="off" data-feature="off">')
  })

  it('leaves a file without an html tag as it is', () => {
    expect(switchOff('{"a": 1}', ATTRIBUTE)).toBe('{"a": 1}')
  })
})

describe('isSwitchedOff', () => {
  afterEach(() => document.documentElement.removeAttribute(ATTRIBUTE))

  it('is on unless the published page says otherwise', () => {
    expect(isSwitchedOff(ATTRIBUTE)).toBe(false)
    document.documentElement.setAttribute(ATTRIBUTE, 'off')
    expect(isSwitchedOff(ATTRIBUTE)).toBe(true)
  })
})
