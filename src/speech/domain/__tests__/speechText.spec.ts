import { describe, expect, it } from 'vitest'
import { flatText, sentencePieces, sentences } from '../speechText.ts'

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

describe('sentencePieces', () => {
  it('says where each piece sits in the flattened text', () => {
    const text = '  Une   classe. Un objet !'
    const pieces = sentencePieces(text, 400)
    expect(pieces).toEqual([
      { text: 'Une classe.', start: 0, end: 11 },
      { text: 'Un objet !', start: 12, end: 22 },
    ])
    expect(pieces.map((piece) => flatText(text).slice(piece.start, piece.end))).toEqual([
      'Une classe.',
      'Un objet !',
    ])
  })

  it('keeps the places of the parts of a sentence cut between words', () => {
    const pieces = sentencePieces('un deux trois quatre', 8)
    expect(pieces.map(({ text, start, end }) => [text, start, end])).toEqual([
      ['un deux', 0, 7],
      ['trois', 8, 13],
      ['quatre', 14, 20],
    ])
  })
})
