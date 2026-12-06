import { describe, expect, it } from 'vitest'
import { sentences } from '../speechText.ts'

describe('sentences', () => {
  it('cuts a text after each end of sentence', () => {
    expect(sentences('Une classe. Un objet ! Pourquoi ? Voilà…', 400)).toEqual([
      'Une classe.',
      'Un objet !',
      'Pourquoi ?',
      'Voilà…',
    ])
  })

  it('keeps decimal numbers and abbreviations of one letter whole', () => {
    expect(sentences('Elle mesure 3.5 m. Voir p. 12 du livre.', 400)).toEqual([
      'Elle mesure 3.5 m.',
      'Voir p. 12 du livre.',
    ])
  })

  it('cuts a sentence that is too long between words', () => {
    const long = 'un deux trois quatre cinq six'
    expect(sentences(long, 10)).toEqual(['un deux', 'trois', 'quatre', 'cinq six'])
  })

  it('gathers the spaces and drops what is empty', () => {
    expect(sentences('  Un\n  texte.   \n ', 400)).toEqual(['Un texte.'])
    expect(sentences('   ', 400)).toEqual([])
  })
})
