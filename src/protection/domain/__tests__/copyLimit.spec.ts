import { describe, expect, it } from 'vitest'
import { limitCopy, sourceLine, withSource } from '../copyLimit.ts'

describe('limitCopy', () => {
  it('keeps a short selection whole', () => {
    expect(limitCopy('Le moment d’une force', 24)).toEqual({
      excerpt: 'Le moment d’une force',
      words: 4,
      cut: false,
    })
  })

  it('keeps the first words of a long selection, then an ellipsis', () => {
    const result = limitCopy('un deux trois quatre cinq six', 4)
    expect(result).toEqual({ excerpt: 'un deux trois quatre …', words: 6, cut: true })
  })

  it('keeps the line breaks of the words it keeps', () => {
    expect(limitCopy('Titre\n\nun deux trois', 3).excerpt).toBe('Titre\n\nun deux …')
  })

  it('trims the spaces around the selection', () => {
    expect(limitCopy('  un deux  \n', 5)).toEqual({ excerpt: 'un deux', words: 2, cut: false })
  })

  it('counts a selection of exactly the limit as whole', () => {
    expect(limitCopy('un deux trois', 3).cut).toBe(false)
  })
})

describe('sourceLine', () => {
  it('names the page, the author, the address and the licence', () => {
    expect(
      sourceLine({
        title: 'Le moment d’une force',
        url: 'https://example.org/cours/moment',
        author: 'Marklhor',
        licence: 'CC BY-NC-ND 4.0',
      }),
    ).toBe(
      'Source : « Le moment d’une force », Marklhor, https://example.org/cours/moment, licence CC BY-NC-ND 4.0',
    )
  })

  it('leaves out what is unknown', () => {
    expect(sourceLine({ title: 'Cours', url: 'https://example.org/' })).toBe(
      'Source : « Cours », https://example.org/',
    )
  })
})

describe('withSource', () => {
  it('puts the source on its own line after the excerpt', () => {
    expect(withSource('un deux …', 'Source : « Cours », https://example.org/')).toBe(
      'un deux …\n\nSource : « Cours », https://example.org/',
    )
  })
})
