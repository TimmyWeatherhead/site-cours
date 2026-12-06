import { describe, expect, it } from 'vitest'
import { phonemeIds } from '../phonemes.ts'

const MAP = { _: [0], '^': [1], $: [2], ' ': [3], a: [14], b: [15], ɔ: [54] }

describe('phonemeIds', () => {
  it('frames the phonemes as Piper expects: start, pad after each, end', () => {
    expect(phonemeIds(['b', 'a'], MAP)).toEqual([1, 0, 15, 0, 14, 0, 2])
  })

  it('leaves out a phoneme the voice does not know', () => {
    expect(phonemeIds(['b', '?', 'ɔ'], MAP)).toEqual([1, 0, 15, 0, 54, 0, 2])
  })

  it('keeps the spaces between words', () => {
    expect(phonemeIds(['a', ' ', 'a'], MAP)).toEqual([1, 0, 14, 0, 3, 0, 14, 0, 2])
  })

  it('needs the start, end and pad symbols of the voice', () => {
    expect(() => phonemeIds(['a'], { a: [14] })).toThrow('Table de phonèmes')
  })
})
