import { describe, expect, it } from 'vitest'
import { CACHE_NAME, cacheKey, cacheStrategy, isOutdatedCache } from '../cachePolicy.ts'

const SCOPE = 'https://exemple.github.io/site-cours/'
const get = (url: string, mode = 'cors') => ({ method: 'GET', mode, url })

describe('cache policy of the service worker', () => {
  it("drops its own old copies, never those of Timmy's home page on the same address", () => {
    expect(isOutdatedCache('site-cours-hors-ligne-v1')).toBe(true)
    expect(isOutdatedCache(CACHE_NAME)).toBe(false)
    expect(isOutdatedCache('accueil-timmy-hors-ligne-v1')).toBe(false)
  })

  it('asks the network first for the pages and the content, to show the last publication', () => {
    expect(cacheStrategy(get(`${SCOPE}cours/informatique/python/poo`, 'navigate'), SCOPE)).toBe(
      'network-first',
    )
    expect(cacheStrategy(get(`${SCOPE}content/catalog.json`), SCOPE)).toBe('network-first')
    expect(cacheStrategy(get(`${SCOPE}content/courses/informatique/python/poo.json`), SCOPE)).toBe(
      'network-first',
    )
  })

  it('asks the network first for the images of the courses, which can be corrected', () => {
    expect(cacheStrategy(get(`${SCOPE}content/media/informatique/uml/acteur.svg`), SCOPE)).toBe(
      'network-first',
    )
  })

  it('uses the copy kept first for files that never change under one address', () => {
    expect(cacheStrategy(get(`${SCOPE}assets/index-a1b2c3.js`), SCOPE)).toBe('cache-first')
  })

  it('leaves alone other sites and anything but reading', () => {
    expect(cacheStrategy(get('https://github.com/TimmyWeatherhead'), SCOPE)).toBe('none')
    expect(cacheStrategy({ method: 'POST', mode: 'cors', url: `${SCOPE}x` }, SCOPE)).toBe('none')
  })

  it('keeps one copy per page, whatever the anchor or the search words', () => {
    expect(cacheKey(`${SCOPE}recherche?q=uml#r`, 'navigate')).toBe(`${SCOPE}recherche`)
    expect(cacheKey(`${SCOPE}assets/a.js?v=1`, 'cors')).toBe(`${SCOPE}assets/a.js?v=1`)
  })
})
