import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { animateFavicon } from '../animateFavicon.ts'
import { CYCLE_MS, FRAME_STEPS, frameFile } from '../faviconMorph.ts'

function tabIcon(): HTMLLinkElement {
  const link = document.createElement('link')
  link.rel = 'icon'
  link.href = '/site/favicon/morph-00.svg'
  document.head.append(link)
  return link
}

function reducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
    removeEventListener() {},
  }))
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('animateFavicon', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    setHidden(false)
    document.head.innerHTML = ''
  })

  it('shows in the tab each image of the change, from the site folder', () => {
    reducedMotion(false)
    const link = tabIcon()
    const stop = animateFavicon(link, '/site/')
    vi.advanceTimersByTime(CYCLE_MS * 0.6)
    expect(link.getAttribute('href')).toBe(`/site/${frameFile(FRAME_STEPS)}`)
    vi.advanceTimersByTime(CYCLE_MS * 0.4)
    expect(link.getAttribute('href')).toBe(`/site/${frameFile(0)}`)
    stop()
  })

  it('changes the icon only when the image changes', () => {
    reducedMotion(false)
    const link = tabIcon()
    const changes: string[] = []
    new MutationObserver((records) => records.forEach(() => changes.push(link.href))).observe(
      link,
      { attributes: true },
    )
    const stop = animateFavicon(link, '/site/')
    vi.advanceTimersByTime(CYCLE_MS * 0.3)
    stop()
    return Promise.resolve().then(() => expect(changes).toEqual([]))
  })

  it('rests while the tab is in the background', () => {
    reducedMotion(false)
    const link = tabIcon()
    const stop = animateFavicon(link, '/site/')
    setHidden(true)
    vi.advanceTimersByTime(CYCLE_MS * 0.6)
    expect(link.getAttribute('href')).toBe('/site/favicon/morph-00.svg')
    setHidden(false)
    vi.advanceTimersByTime(CYCLE_MS * 0.6)
    expect(link.getAttribute('href')).toBe(`/site/${frameFile(FRAME_STEPS)}`)
    stop()
  })

  it('keeps the still cube when the visitor asked for less motion', () => {
    reducedMotion(true)
    const link = tabIcon()
    const stop = animateFavicon(link, '/site/')
    vi.advanceTimersByTime(CYCLE_MS * 0.6)
    expect(link.getAttribute('href')).toBe('/site/favicon/morph-00.svg')
    stop()
  })
})
