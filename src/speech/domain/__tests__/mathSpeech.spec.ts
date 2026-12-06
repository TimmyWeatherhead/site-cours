import { describe, expect, it } from 'vitest'
import { mathSpeech, type MathNode, type MathWords } from '../mathSpeech.ts'

const WORDS: MathWords = {
  operators: { '=': 'égale', '+': 'plus', '⋅': 'fois', '(': '', ')': '' },
  squared: 'au carré',
  cubed: 'au cube',
  power: 'puissance',
  subscript: 'indice',
  fraction: 'sur',
  squareRoot: 'racine carrée de',
  root: 'racine',
  formula: 'formule',
}

const node = (localName: string, ...children: Array<MathNode | string>): MathNode => {
  const kids = children.filter((child): child is MathNode => typeof child !== 'string')
  const text = children
    .map((child) => (typeof child === 'string' ? child : child.textContent))
    .join('')
  return { localName, children: kids, textContent: text }
}
const mi = (text: string) => node('mi', text)
const mn = (text: string) => node('mn', text)
const mo = (text: string) => node('mo', text)

describe('mathSpeech', () => {
  it('reads a square, a sum and an equality', () => {
    const formula = node('mrow', node('msup', mi('x'), mn('2')), mo('+'), mn('1'), mo('='), mi('y'))
    expect(mathSpeech(formula, WORDS)).toBe('x au carré plus 1 égale y')
  })

  it('reads a cube and any other power', () => {
    expect(mathSpeech(node('msup', mi('a'), mn('3')), WORDS)).toBe('a au cube')
    expect(mathSpeech(node('msup', mi('e'), node('mrow', mi('i'), mi('a'))), WORDS)).toBe(
      'e puissance i a',
    )
  })

  it('reads a fraction, a root and an index', () => {
    expect(mathSpeech(node('mfrac', mi('a'), mi('b')), WORDS)).toBe('a sur b')
    expect(mathSpeech(node('msqrt', mn('2')), WORDS)).toBe('racine carrée de 2')
    expect(mathSpeech(node('msub', mi('u'), mi('n')), WORDS)).toBe('u indice n')
  })

  it('leaves out the TeX source and the brackets', () => {
    const formula = node(
      'semantics',
      node('mrow', mo('('), mi('a'), mo('⋅'), mi('b'), mo(')')),
      node('annotation', 'a \\cdot b'),
    )
    expect(mathSpeech(formula, WORDS)).toBe('a fois b')
  })

  it('reads an unknown symbol as it is', () => {
    expect(mathSpeech(node('mrow', mi('a'), mo('∘'), mi('b')), WORDS)).toBe('a ∘ b')
  })
})
