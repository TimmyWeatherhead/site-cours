import { describe, expect, it } from 'vitest'
import { cssString, licenceMeaning, pageMarginRules } from '../printCredits.ts'

describe('cssString', () => {
  it('escapes quotes, backslashes and line breaks', () => {
    expect(cssString('Le "C" \\ x\ny')).toBe('"Le \\"C\\" \\\\ x y"')
  })
})

describe('pageMarginRules', () => {
  const credits = {
    title: 'La dérivation',
    author: 'Timmy Weatherhead',
    licence: 'CC BY-SA 4.0',
    site: 'timmyweatherhead.github.io/site-cours',
  }

  it('puts the title on the left, the credits and page number on the right', () => {
    const rules = pageMarginRules(credits)
    expect(rules).toContain('@bottom-left { content: "La dérivation";')
    expect(rules).toContain(
      '@bottom-right { content: "Timmy Weatherhead · CC BY-SA 4.0 · page " counter(page) " / " counter(pages);',
    )
    expect(rules).toContain('@top-right { content: "timmyweatherhead.github.io/site-cours";')
  })

  it('says who made the site in the middle, in the pixel font', () => {
    const rules = pageMarginRules(credits)
    expect(rules).toContain(
      '@bottom-center { content: "Réalisé par Marklhor"; font-family: Silkscreen',
    )
  })

  it('leaves out what is unknown', () => {
    const rules = pageMarginRules({ ...credits, author: null, licence: null })
    expect(rules).toContain('content: "page " counter(page)')
  })
})

describe('licenceMeaning', () => {
  it('says what a Creative Commons licence allows', () => {
    expect(licenceMeaning('CC BY-SA 4.0')).toBe(
      "vous pouvez copier, modifier et partager ce cours en citant l'auteur et en gardant la même licence.",
    )
    expect(licenceMeaning('CC BY 4.0')).toBe(
      "vous pouvez copier, modifier et partager ce cours en citant l'auteur.",
    )
    expect(licenceMeaning('CC BY-NC-ND 4.0')).toBe(
      "vous pouvez copier et partager ce cours sans le modifier en citant l'auteur et sans usage commercial.",
    )
    expect(licenceMeaning('CC0')).toBe(
      'vous pouvez copier, modifier et partager ce cours librement.',
    )
  })

  it('says nothing about an unknown licence', () => {
    expect(licenceMeaning('Tous droits réservés')).toBeNull()
  })
})
