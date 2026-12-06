/**
 * The formulas are written with KaTeX, as in the courses, and read with the
 * words of config/reading-aloud.json: the test hears what the visitor hears.
 */
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { mathSpeech, type MathNode } from '../mathSpeech.ts'
import { readSpokenWords } from '../spokenWords.ts'

const { words } = readSpokenWords(wordsJson)

function say(tex: string): string {
  const holder = document.createElement('div')
  holder.innerHTML = katex.renderToString(tex, { output: 'mathml' })
  return mathSpeech(holder.querySelector('math') as unknown as MathNode, words.math)
}

describe('mathSpeech', () => {
  it('reads powers, sums and equalities', () => {
    expect(say('x^2+1=y')).toBe('x au carré plus 1 égale y')
    expect(say('a^3')).toBe('a au cube')
    expect(say('10^{-3}')).toBe('10 puissance moins 3')
  })

  it('reads a group in brackets raised to a power with « le tout »', () => {
    expect(say('(x+1)^2')).toBe('x plus 1, le tout au carré')
  })

  it('reads a function applied to a value: f(x), f′(x), cos(2x), ln x', () => {
    expect(say("f'(x)=\\cos(2x)")).toBe('f prime de x égale cosinus de 2 x')
    expect(say('\\ln x')).toBe('logarithme népérien de x')
    expect(say('g(x+1)')).toBe('g de, x plus 1')
  })

  it('reads a short fraction « a sur b », a long one with its pauses', () => {
    expect(say('\\frac{a}{b}')).toBe('a sur b')
    expect(say('\\frac{a+b}{c}')).toBe('a plus b, le tout sur, c')
  })

  it('reads roots', () => {
    expect(say('\\sqrt{2}')).toBe('racine carrée de 2')
    expect(say('\\sqrt{x+1}')).toBe('racine carrée de, x plus 1')
    expect(say('\\sqrt[3]{8}')).toBe('racine 3-ième de 8')
  })

  it('reads sums, integrals and limits as a teacher says them', () => {
    expect(say('\\sum_{k=1}^{n} k')).toBe("la somme, pour k égale 1, jusqu'à n, de k")
    expect(say('\\int_a^b f(x)\\,dx')).toBe("l'intégrale de a à b de f de x d x")
    expect(say('\\lim_{x \\to 0} \\frac{\\sin x}{x}')).toBe(
      'la limite, quand x tend vers 0, de sinus de x sur x',
    )
  })

  it('reads vectors, bars, hats, Greek letters and indices', () => {
    expect(say('\\vec{AB}')).toBe('vecteur A B')
    expect(say('\\overrightarrow{AB}')).toBe('vecteur A B')
    expect(say('\\overline{x}')).toBe('x barre')
    expect(say('\\hat{y}')).toBe('y chapeau')
    expect(say('\\alpha \\in \\mathbb{R}')).toBe('alpha appartient à R')
    expect(say('u_n')).toBe('u indice n')
  })

  it('reads an absolute value and a matrix', () => {
    expect(say('\\lvert x \\rvert')).toBe('valeur absolue de x')
    expect(say('\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}')).toBe(
      'la matrice de lignes : 1, 2; puis 3, 4',
    )
  })

  it('reads a decimal number as it is written, and leaves out the TeX source', () => {
    expect(say('3{,}5')).toBe('3,5')
    expect(say('a \\cdot b')).toBe('a fois b')
  })

  it('reads an unknown symbol as it is', () => {
    expect(say('a \\star b')).toBe('a ⋆ b')
  })
})
