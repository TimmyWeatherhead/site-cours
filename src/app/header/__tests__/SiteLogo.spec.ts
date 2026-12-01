import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { faviconShapes } from '../../favicon/faviconMorph.ts'
import SiteLogo, { LOGO_CHANGE_MS, LOGO_HOLD_MS } from '../SiteLogo.vue'

function reducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
    removeEventListener() {},
  }))
}

const outline = (logo: ReturnType<typeof mount>) => logo.find('path.outline').attributes('d')

describe('SiteLogo', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('draws the cube of the tab icon, as a decoration screen readers skip', () => {
    reducedMotion(false)
    const logo = mount(SiteLogo)
    expect(logo.find('svg').attributes('aria-hidden')).toBe('true')
    expect(outline(logo)).toBe(faviconShapes(0).outline)
    logo.unmount()
  })

  it('stays a cube for 45 seconds, turns into a sphere, then back 45 seconds later', async () => {
    reducedMotion(false)
    const logo = mount(SiteLogo)
    expect(LOGO_HOLD_MS).toBe(45_000)
    await vi.advanceTimersByTimeAsync(LOGO_HOLD_MS - 1000)
    expect(outline(logo)).toBe(faviconShapes(0).outline)
    await vi.advanceTimersByTimeAsync(1000 + LOGO_CHANGE_MS + 100)
    expect(outline(logo)).toBe(faviconShapes(1).outline)
    await vi.advanceTimersByTimeAsync(LOGO_HOLD_MS + LOGO_CHANGE_MS)
    expect(outline(logo)).toBe(faviconShapes(0).outline)
    logo.unmount()
  })

  it('keeps the still cube when the visitor asked for less motion', async () => {
    reducedMotion(true)
    const logo = mount(SiteLogo)
    await vi.advanceTimersByTimeAsync(LOGO_HOLD_MS + LOGO_CHANGE_MS + 100)
    expect(outline(logo)).toBe(faviconShapes(0).outline)
    logo.unmount()
  })
})
