import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { withoutStyleAttributes } from '../markdownItMath.ts'

const render = (markdown: string) => createMarkdownItRenderer().render(markdown, 1)

describe('maths formulas', () => {
  it('renders $…$ as a formula in the text, with MathML for screen readers', () => {
    const { html, warnings } = render('Si $a \\neq 0$, alors…\n')
    expect(html).toContain('<span class="katex">')
    expect(html).toContain('<math')
    expect(html).not.toContain('$')
    expect(warnings).toEqual([])
  })

  it('leaves amounts of money and escaped dollars as text', () => {
    expect(render('Entre 5 $ et 10 $.\n').html).toBe('<p>Entre 5 $ et 10 $.</p>\n')
    expect(render('Prix : 3$ puis 4$.\n').html).not.toContain('katex')
    expect(render('Un \\$x\\$ littéral.\n').html).not.toContain('katex')
  })

  it('renders $$ … $$ on its own lines as a formula block that keeps its source', () => {
    const { html } = render('Les solutions :\n$$\nx = \\frac{-b}{2a}\n$$\nFin.\n')
    expect(html).toContain('<div class="math-block" data-tex="x = \\frac{-b}{2a}">')
    expect(html).toContain('katex-display')
    expect(html).toContain('<p>Fin.</p>')
  })

  it('accepts $$ … $$ on one line and a ```math fence', () => {
    expect(render('$$ E = mc^2 $$\n').html).toContain('data-tex="E = mc^2"')
    expect(render('```math\nE = mc^2\n```\n').html).toContain('data-tex="E = mc^2"')
  })

  it('writes no style attribute, which the security policy of the site would block', () => {
    const { html } = render('$\\frac{1}{2}$\n\n$$\\int_0^1 x\\,dx$$\n')
    expect(html).not.toMatch(/ style="/)
    expect(html).toMatch(/ data-style="/)
  })

  it('shows a formula KaTeX cannot read as its source, with a warning on its line', () => {
    const { html, warnings } = render('Texte.\n\n$$\n\\frac{1}{\n$$\n\nEt $\\oops{x}$.\n')
    expect(html).toContain('<code class="math-error">\\frac{1}{</code>')
    expect(warnings.map(({ code, line }) => [code, line])).toEqual([
      ['invalid-math', 3],
      ['invalid-math', 7],
    ])
  })

  it('searches the source of a formula block like code', () => {
    const { sections } = render('$$\nE = mc^2\n$$\n')
    expect(sections[0]?.code).toBe('E = mc^2')
  })
})

describe('withoutStyleAttributes', () => {
  it('moves every style attribute to data-style', () => {
    expect(withoutStyleAttributes('<span class="strut" style="height:1em;"></span>')).toBe(
      '<span class="strut" data-style="height:1em;"></span>',
    )
  })
})
