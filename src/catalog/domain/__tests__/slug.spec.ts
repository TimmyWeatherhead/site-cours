import { describe, expect, it } from 'vitest'
import { slugify } from '../slug.ts'

describe('slugify', () => {
  it('lowercases and removes accents', () => {
    expect(slugify('Débutant')).toBe('debutant')
    expect(slugify('Avancé')).toBe('avance')
  })

  it('joins words with a single dash and trims dashes', () => {
    expect(slugify('  Les classes : héritage !  ')).toBe('les-classes-heritage')
    expect(slugify('Très   avancé')).toBe('tres-avance')
  })

  it('returns an empty text when nothing is left', () => {
    expect(slugify('!?')).toBe('')
  })
})
