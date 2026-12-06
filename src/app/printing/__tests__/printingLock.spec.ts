import { afterEach, describe, expect, it } from 'vitest'
import {
  PRINTING_ATTRIBUTE,
  PRINTING_OFF,
  isPrintShortcut,
  lockPrinting,
  printingAllowed,
  withPrintingOff,
} from '../printingLock.ts'

describe('withPrintingOff', () => {
  it('marks the page so that its print style shows nothing but a notice', () => {
    expect(withPrintingOff('<!doctype html><html lang="fr"><head></head></html>')).toBe(
      '<!doctype html><html lang="fr" data-printing="off"><head></head></html>',
    )
  })

  it('marks a page only once', () => {
    const marked = withPrintingOff('<html><body></body></html>')
    expect(withPrintingOff(marked)).toBe(marked)
  })

  it('leaves a file without an html tag as it is', () => {
    expect(withPrintingOff('{"a": 1}')).toBe('{"a": 1}')
  })
})

describe('printingAllowed', () => {
  afterEach(() => document.documentElement.removeAttribute(PRINTING_ATTRIBUTE))

  it('allows printing unless the published page says otherwise', () => {
    expect(printingAllowed()).toBe(true)
    document.documentElement.setAttribute(PRINTING_ATTRIBUTE, PRINTING_OFF)
    expect(printingAllowed()).toBe(false)
  })
})

describe('isPrintShortcut', () => {
  const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init)

  it('recognises Ctrl + P and ⌘ + P, in capitals too', () => {
    expect(isPrintShortcut(key({ key: 'p', ctrlKey: true }))).toBe(true)
    expect(isPrintShortcut(key({ key: 'P', metaKey: true, shiftKey: true }))).toBe(true)
  })

  it('ignores the letter alone and other shortcuts', () => {
    expect(isPrintShortcut(key({ key: 'p' }))).toBe(false)
    expect(isPrintShortcut(key({ key: 's', ctrlKey: true }))).toBe(false)
  })
})

describe('lockPrinting', () => {
  afterEach(() => document.documentElement.removeAttribute(PRINTING_ATTRIBUTE))

  it('stops the print shortcut when printing is off', () => {
    document.documentElement.setAttribute(PRINTING_ATTRIBUTE, PRINTING_OFF)
    const unlock = lockPrinting(window)
    const shortcut = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })
    window.dispatchEvent(shortcut)
    expect(shortcut.defaultPrevented).toBe(true)
    unlock()
  })

  it('does nothing when printing is allowed', () => {
    const unlock = lockPrinting(window)
    const shortcut = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })
    window.dispatchEvent(shortcut)
    expect(shortcut.defaultPrevented).toBe(false)
    unlock()
  })
})
