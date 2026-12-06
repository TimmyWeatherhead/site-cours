import { describe, expect, it } from 'vitest'
import { speakableBlocks } from '../speakableBlocks.ts'
import type { MathWords } from '../../domain/mathSpeech.ts'

const WORDS: MathWords = {
  operators: { '+': 'plus' },
  squared: 'au carré',
  cubed: 'au cube',
  power: 'puissance',
  subscript: 'indice',
  fraction: 'sur',
  squareRoot: 'racine carrée de',
  root: 'racine',
  formula: 'formule',
}

function article(html: string) {
  const element = document.createElement('article')
  element.innerHTML = html
  return element
}

const texts = (html: string) => speakableBlocks(article(html), WORDS).map((block) => block.text)

describe('speakableBlocks', () => {
  it('reads headings, paragraphs and items in the order of the page', () => {
    expect(texts('<h2>Titre</h2><p>Un texte.</p><ul><li>Un</li><li>Deux</li></ul>')).toEqual([
      'Titre',
      'Un texte.',
      'Un',
      'Deux',
    ])
  })

  it('reads an item once, without the list nested in it', () => {
    expect(texts('<ul><li>Parent<ul><li>Enfant</li></ul></li></ul>')).toEqual(['Parent', 'Enfant'])
  })

  it('reads an item made of paragraphs paragraph by paragraph', () => {
    expect(texts('<ol><li><p>Premier.</p><p>Second.</p></li></ol>')).toEqual([
      'Premier.',
      'Second.',
    ])
  })

  it('does not read code, buttons, nor a closed part', () => {
    const html =
      '<p>Avant <button>Copier</button></p><pre><code>x = 1</code></pre>' +
      '<details><summary>Démonstration</summary><p>Caché.</p></details>' +
      '<details open><summary>Ouverte</summary><p>Visible.</p></details>'
    expect(texts(html)).toEqual(['Avant', 'Visible.'])
  })

  it('reads a formula in words, not its TeX source nor its drawing', () => {
    const html =
      '<p>On a <span class="katex"><span class="katex-mathml"><math><semantics><mrow>' +
      '<msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mn>1</mn></mrow>' +
      '<annotation encoding="application/x-tex">x^2+1</annotation></semantics></math></span>' +
      '<span class="katex-html" aria-hidden="true">x2+1</span></span>.</p>'
    expect(texts(html)).toEqual(['On a x au carré plus 1 .'])
  })

  it('reads the caption of a diagram, not the diagram', () => {
    expect(
      texts(
        '<figure class="diagram"><img alt="Schéma"><figcaption>Le schéma</figcaption></figure>',
      ),
    ).toEqual(['Le schéma'])
  })

  it('keeps the element of each piece, to show which one is heard', () => {
    const page = article('<p id="a">Un.</p>')
    expect(speakableBlocks(page, WORDS)[0]?.element.id).toBe('a')
  })
})
