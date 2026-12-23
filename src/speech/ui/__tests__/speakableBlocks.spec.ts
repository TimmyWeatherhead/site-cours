import { describe, expect, it } from 'vitest'
import { EASY_READ, speakableBlocks } from '../speakableBlocks.ts'
import wordsJson from '../../../../config/reading-aloud.json'
import { readSpokenWords } from '../../domain/spokenWords.ts'

const { words: WORDS } = readSpokenWords(wordsJson)

function article(html: string) {
  const element = document.createElement('article')
  element.innerHTML = html
  return element
}

const texts = (html: string) => speakableBlocks(article(html), WORDS).map((block) => block.text)

describe('speakableBlocks', () => {
  it('reads headings, paragraphs and items in the order of the page, each ending with a stop', () => {
    expect(texts('<h2>Titre</h2><p>Un texte.</p><ul><li>Un</li><li>Deux</li></ul>')).toEqual([
      'Titre.',
      'Un texte.',
      'Un.',
      'Deux.',
    ])
  })

  it('reads an item once, without the list nested in it', () => {
    expect(texts('<ul><li>Parent<ul><li>Enfant</li></ul></li></ul>')).toEqual([
      'Parent.',
      'Enfant.',
    ])
  })

  it('reads an item made of paragraphs paragraph by paragraph', () => {
    expect(texts('<ol><li><p>Premier.</p><p>Second.</p></li></ol>')).toEqual([
      'Premier.',
      'Second.',
    ])
  })

  it('does not read the table of contents placed in the text', () => {
    expect(texts('<nav><ul><li><a>1 Titre</a></li></ul></nav><p>Un texte.</p>')).toEqual([
      'Un texte.',
    ])
  })

  it('does not read code, buttons, nor a closed part', () => {
    const html =
      '<p>Avant <button>Copier</button></p><pre><code>x = 1</code></pre>' +
      '<details><summary>Démonstration</summary><p>Caché.</p></details>' +
      '<details open><summary>Ouverte</summary><p>Visible.</p></details>'
    expect(texts(html)).toEqual(['Avant.', 'Visible.'])
  })

  it('reads a formula in words, not its TeX source nor its drawing', () => {
    const html =
      '<p>On a <span class="katex"><span class="katex-mathml"><math><semantics><mrow>' +
      '<msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mn>1</mn></mrow>' +
      '<annotation encoding="application/x-tex">x^2+1</annotation></semantics></math></span>' +
      '<span class="katex-html" aria-hidden="true">x2+1</span></span>.</p>'
    expect(texts(html)).toEqual(['On a x au carré plus 1.'])
  })

  it('describes a diagram by its boxes and arrows, from its source', () => {
    const html =
      '<figure class="diagram"><img alt="Schéma"><div class="diagram-code" hidden><pre><code>' +
      'flowchart TB\n  A[Mesure] --&gt; B[Décision]</code></pre></div></figure>'
    expect(texts(html)).toEqual([
      'Schéma de 2 cases, de haut en bas. « Mesure » mène à « Décision ».',
    ])
  })

  it('describes a drawing by its text', () => {
    expect(texts('<p><img src="a.svg" alt="Poutre sur deux appuis."></p>')).toEqual([
      'Dessin : Poutre sur deux appuis.',
    ])
  })

  it('explains a table line by line, with the words of its columns', () => {
    const html =
      '<table><thead><tr><th>x</th><th>f(x)</th></tr></thead>' +
      '<tbody><tr><td>0</td><td>1</td></tr><tr><td>1</td><td>3</td></tr></tbody></table>'
    expect(texts(html)).toEqual([
      'Tableau de 2 lignes et 2 colonnes. Colonnes : x, f(x).',
      'Ligne 1, 0 : f(x) : 1.',
      'Ligne 2, 1 : f(x) : 3.',
    ])
    const blocks = speakableBlocks(article(html), WORDS)
    expect(blocks.map((block) => block.element.localName)).toEqual(['tr', 'tr', 'tr'])
  })

  it('reads a formula on its own line', () => {
    const html =
      '<div class="math-block"><span class="katex-display"><span class="katex"><span class="katex-mathml">' +
      '<math><mrow><mi>a</mi><mo>=</mo><mn>2</mn></mrow></math></span></span></span>' +
      '<button>Copier LaTeX</button></div>'
    expect(texts(html)).toEqual(['a égale 2.'])
  })

  it('leaves out the parts asked, such as the boxes « Facile à lire »', () => {
    const page = article(
      '<p>Cours.</p><details class="easy-read" open><summary>Facile à lire</summary><p>Facile.</p></details>',
    )
    expect(speakableBlocks(page, WORDS, { leaveOut: EASY_READ }).map((b) => b.text)).toEqual([
      'Cours.',
    ])
    const box = page.querySelector('details') as HTMLElement
    expect(speakableBlocks(box, WORDS).map((b) => b.text)).toEqual(['Facile.'])
  })

  it('reads a word of the glossary, not its definition', () => {
    const html =
      '<p>Une <span class="glossary-term"><button class="glossary-word">aire</button>' +
      '<span class="glossary-pop" role="tooltip">aire : surface. niveau 6e</span></span> plane.</p>'
    expect(texts(html)).toEqual(['Une aire plane.'])
  })

  it('leaves out the headers of a course and the numbers of the sections', () => {
    const html =
      '<blockquote><p><strong>Fil rouge 1</strong> · Vient de : intégrales</p></blockquote>' +
      '<h2><span class="heading-number">1.2</span> Les formules</h2>' +
      '<blockquote><p>Une citation.</p></blockquote>'
    expect(texts(html)).toEqual(['Les formules.', 'Une citation.'])
  })

  it('says units, code and symbols of the running text as a person does', () => {
    const html =
      '<p>Un arbre de 1,2 m tourne à 1 450 tr/min : τ = 39 MPa.</p>' +
      '<p>On appelle <code>chat.se_deplacer()</code> puis <code>__init__</code>.</p>'
    expect(texts(html)).toEqual([
      'Un arbre de 1,2 mètre tourne à 1450 tours par minute : tau égale 39 mégapascals.',
      'On appelle chat point se deplacer puis init.',
    ])
  })

  it('waits longer after a heading than after a paragraph or an item', () => {
    const [heading, paragraph, item] = speakableBlocks(
      article('<h2>Titre</h2><p>Texte.</p><ul><li>Un</li></ul>'),
      WORDS,
    )
    expect(heading?.pause).toBe(WORDS.pauses.heading)
    expect(paragraph?.pause).toBe(WORDS.pauses.block)
    expect(item?.pause).toBe(WORDS.pauses.item)
  })

  it('finds in the page the sentence heard, formulas included', () => {
    const page = article(
      '<p>Un <em>mot</em>. Puis <span class="katex"><span class="katex-mathml"><math><mi>x</mi></math></span></span> fin.</p>',
    )
    const [block] = speakableBlocks(page, WORDS)
    expect(block?.text).toBe('Un mot. Puis x fin.')
    expect(block?.rangeOf(0, 7)?.toString()).toBe('Un mot.')
    expect(block?.rangeOf(8, 19)?.toString()).toBe('Puis x fin.')
  })

  it('keeps the element of each piece, to show which one is heard', () => {
    const page = article('<p id="a">Un.</p>')
    expect(speakableBlocks(page, WORDS)[0]?.element.id).toBe('a')
  })
})
