import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import type { PageLayout } from '../../domain/marginDecor.ts'

const layout = vi.hoisted(() => ({ current: undefined as PageLayout | undefined }))
vi.mock('../pageLayout.ts', () => ({
  CONTENT_SELECTOR: '#contenu',
  readPageLayout: () => layout.current,
  remInPixels: () => 16,
}))

const { default: MarginDecor } = await import('../MarginDecor.vue')

function reducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
    removeEventListener() {},
  }))
}

const WIDE: PageLayout = {
  viewportWidth: 2000,
  contentStart: 0,
  column: { left: 480, right: 1520 },
}
const WITH_SIDE_BAR: PageLayout = { ...WIDE, contentStart: 300 }
const PHONE: PageLayout = { viewportWidth: 390, contentStart: 0, column: { left: 0, right: 390 } }

async function mounted(page: PageLayout) {
  layout.current = page
  const decor = mount(MarginDecor)
  await nextTick()
  return decor
}

const turnOf = (decor: ReturnType<typeof mount>) =>
  decor.find('.gear.driving').attributes('transform')

describe('MarginDecor', () => {
  beforeEach(() => reducedMotion(false))
  afterEach(() => vi.unstubAllGlobals())

  it('writes the author name on the left and draws the gears on the right of a wide page', async () => {
    const decor = await mounted(WIDE)
    expect(decor.find('.margin-left .author-tag').text()).toBe('Marklhor')
    expect(decor.findAll('.margin-right .gear')).toHaveLength(2)
    expect(decor.attributes('aria-hidden')).toBe('true')
    decor.unmount()
  })

  it('leaves the left margin to the open side bar', async () => {
    const decor = await mounted(WITH_SIDE_BAR)
    expect(decor.find('.margin-left').exists()).toBe(false)
    expect(decor.find('.margin-right').exists()).toBe(true)
    decor.unmount()
  })

  it('draws nothing on a smartphone', async () => {
    const decor = await mounted(PHONE)
    expect(decor.find('.margin-left').exists()).toBe(false)
    expect(decor.find('.margin-right').exists()).toBe(false)
    decor.unmount()
  })

  it('turns the gears when the page scrolls', async () => {
    const decor = await mounted(WIDE)
    const before = turnOf(decor)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000)
    vi.stubGlobal('innerHeight', 1000)
    vi.stubGlobal('scrollY', 1000)
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await nextTick()
    expect(turnOf(decor)).not.toBe(before)
    decor.unmount()
  })

  it('keeps the gears still when the visitor asks for less motion', async () => {
    reducedMotion(true)
    const decor = await mounted(WIDE)
    const before = turnOf(decor)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000)
    vi.stubGlobal('innerHeight', 1000)
    vi.stubGlobal('scrollY', 1000)
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await nextTick()
    expect(turnOf(decor)).toBe(before)
    decor.unmount()
  })
})
