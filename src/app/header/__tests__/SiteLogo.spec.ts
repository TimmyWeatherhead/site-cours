import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { faviconShapes } from '../../favicon/faviconMorph.ts'
import SiteLogo, { LOGO_CHANGE_MS } from '../SiteLogo.vue'

function reducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
    removeEventListener() {},
  }))
}

const CUBE = faviconShapes(0).outline
const SPHERE = faviconShapes(1).outline
const outline = (logo: ReturnType<typeof mount>) => logo.find('path.outline').attributes('d')
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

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
    expect(outline(logo)).toBe(CUBE)
    logo.unmount()
  })

  it('changes shape after 1, 1, 2 then 3 seconds, as in the Fibonacci sequence', async () => {
    reducedMotion(false)
    const logo = mount(SiteLogo)
    await wait(900)
    expect(outline(logo), `cube for 1 s`).toBe(CUBE)
    await wait(100 + LOGO_CHANGE_MS + 100)
    expect(outline(logo), `then sphere`).toBe(SPHERE)
    await wait(1000 + LOGO_CHANGE_MS)
    expect(outline(logo), `sphere for 1 s, then cube`).toBe(CUBE)
    await wait(1800)
    expect(outline(logo), `cube held 2 s`).toBe(CUBE)
    await wait(200 + LOGO_CHANGE_MS)
    expect(outline(logo), `then sphere for 3 s`).toBe(SPHERE)
    logo.unmount()
  })

  it('shows the other shape while hovered, then takes its cycle back', async () => {
    reducedMotion(false)
    const logo = mount(SiteLogo)
    await wait(500)
    await logo.find('.site-logo').trigger('mouseenter')
    await wait(LOGO_CHANGE_MS + 100)
    expect(outline(logo), `the cube turns into the sphere on hover`).toBe(SPHERE)
    await wait(60_000)
    expect(outline(logo), `and stays so while hovered`).toBe(SPHERE)
    await logo.find('.site-logo').trigger('mouseleave')
    await wait(LOGO_CHANGE_MS + 100)
    expect(outline(logo), `back to the cube it was`).toBe(CUBE)
    await wait(300)
    expect(outline(logo), `the cycle goes on where it stopped`).toBe(CUBE)
    await wait(300 + LOGO_CHANGE_MS)
    expect(outline(logo), `and changes when its time is up`).toBe(SPHERE)
    await logo.find('.site-logo').trigger('mouseenter')
    await wait(LOGO_CHANGE_MS + 100)
    expect(outline(logo), `a sphere turns into the cube on hover`).toBe(CUBE)
    logo.unmount()
  })

  it('keeps the still cube when the visitor asked for less motion, and swaps on hover', async () => {
    reducedMotion(true)
    const logo = mount(SiteLogo)
    await wait(10_000)
    expect(outline(logo)).toBe(CUBE)
    await logo.find('.site-logo').trigger('mouseenter')
    expect(outline(logo), `swap without motion`).toBe(SPHERE)
    await logo.find('.site-logo').trigger('mouseleave')
    expect(outline(logo)).toBe(CUBE)
    logo.unmount()
  })
})
