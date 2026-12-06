import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { fill, readSpokenWords } from '../spokenWords.ts'

describe('readSpokenWords', () => {
  it('accepts the words of the site', () => {
    const { words, problems } = readSpokenWords(wordsJson)
    expect(problems).toEqual([])
    expect(words.follow.fromBottom).toBe(0.75)
    expect(words.math.letters['π']).toBe('pi')
  })

  it('reports each missing word, and a height outside the screen', () => {
    const broken = {
      ...wordsJson,
      math: { ...wordsJson.math, fraction: '' },
      table: { ...wordsJson.table, row: undefined },
      follow: { ...wordsJson.follow, fromBottom: 2 },
    }
    const { problems } = readSpokenWords(broken)
    expect(problems).toEqual(
      expect.arrayContaining([
        'math.fraction : mot manquant.',
        'table.row : mot manquant.',
        expect.stringContaining('follow.fromBottom'),
      ]),
    )
  })
})

describe('fill', () => {
  it('puts the values in the template', () => {
    expect(fill('{x} puissance {n}', { x: 'e', n: 2 })).toBe('e puissance 2')
  })
})
