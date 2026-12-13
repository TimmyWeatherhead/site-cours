import { describe, expect, it } from 'vitest'
import { AI_OPT_OUT_ROBOTS, robotsDirectives, robotsTxt, TDM_RESERVATION } from '../aiOptOut.ts'

describe('robotsDirectives', () => {
  it('asks every page not to be used by artificial intelligences', () => {
    expect(robotsDirectives(true)).toBe(AI_OPT_OUT_ROBOTS.join(', '))
    expect(AI_OPT_OUT_ROBOTS).toEqual(['noai', 'noimageai'])
  })

  it('keeps a page out of the search results when it is not indexed', () => {
    expect(robotsDirectives(false)).toBe('noindex, noai, noimageai')
  })
})

describe('TDM_RESERVATION', () => {
  it('reserves the text and data mining with the TDMRep tag of the W3C', () => {
    expect(TDM_RESERVATION).toEqual({ name: 'tdm-reservation', content: '1' })
  })
})

describe('robotsTxt', () => {
  it('refuses the whole site to each AI crawler and leaves it open to the others', () => {
    expect(robotsTxt(['GPTBot', 'CCBot'], 'https://example.org/site/sitemap.xml')).toBe(
      [
        'User-agent: GPTBot',
        'User-agent: CCBot',
        'Disallow: /',
        '',
        'User-agent: *',
        'Allow: /',
        '',
        'Sitemap: https://example.org/site/sitemap.xml',
        '',
      ].join('\n'),
    )
  })

  it('writes no sitemap line without its address', () => {
    expect(robotsTxt(['GPTBot'])).not.toContain('Sitemap')
  })
})
