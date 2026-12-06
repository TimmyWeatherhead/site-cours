import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { CALCULATION_LABEL } from '../markdownItCalculation.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string) => createMarkdownItRenderer().render(body)

const calculation = md(
  ':::: calcul Dérivée de √(1 + x²)',
  "- [3] L'intérieur est $u = 1 + x^2$.",
  '- [2] On remplace :',
  '',
  '  $$u = 2$$',
  '',
  '- [1] Résultat.',
  '::::',
)

describe('markdownItCalculation', () => {
  it('turns a :::: calcul block into a group of steps marked with their detail level', () => {
    const html = render(calculation).html
    expect(html).toContain(
      `<div class="calculation" role="group" aria-label="${CALCULATION_LABEL} : Dérivée de √(1 + x²)">`,
    )
    expect(html).toContain('<li data-detail="3">')
    expect(html).toContain('<li data-detail="2">')
    expect(html).toContain('<li data-detail="1">')
  })

  it('takes the level out of the text of the step', () => {
    const html = render(calculation).html
    expect(html).not.toContain('[3]')
    expect(html).toContain("L'intérieur est")
    expect(html).toContain('<p>Résultat.</p>')
  })

  it('renders the formulas of the steps', () => {
    const html = render(calculation).html
    expect(html).toContain('class="katex')
    expect(html.lastIndexOf('katex')).toBeLessThan(
      html.indexOf('</div>\n', html.indexOf('data-detail="1"')),
    )
  })

  it('leaves no empty paragraph when a step is only a formula', () => {
    const html = render(md(':::: calcul', '- [1]', '', '  $$x = 1$$', '', '::::')).html
    expect(html).toContain('<li data-detail="1">')
    expect(html).not.toContain('<p></p>')
    expect(html).toContain('class="katex')
  })

  it('names the group « Calcul » when the block has no title', () => {
    const html = render(md(':::: calcul', '- [1] x', '::::')).html
    expect(html).toContain(`aria-label="${CALCULATION_LABEL}"`)
  })

  it('escapes the title', () => {
    const html = render(md(':::: calcul a <b> "c"', '- [1] x', '::::')).html
    expect(html).toContain('aria-label="Calcul : a &lt;b&gt; &quot;c&quot;"')
  })

  it('marks only the steps, not the items of a list inside a step', () => {
    const html = render(
      md(':::: calcul', '- [2] Deux cas :', '  - [9] premier', '- [1] x', '::::'),
    ).html
    expect(html).toContain('<li data-detail="2">')
    expect(html).toContain('<li>[9] premier</li>')
  })

  it('can sit inside a demonstration, which ends after it', () => {
    const html = render(md('::: demonstration', calculation, '', 'Fin.', ':::', '', 'Après.')).html
    const end = html.indexOf('</details>')
    expect(html.indexOf('class="calculation"')).toBeLessThan(end)
    expect(html.indexOf('<p>Fin.</p>')).toBeLessThan(end)
    expect(html.indexOf('<p>Après.</p>')).toBeGreaterThan(end)
  })

  it('leaves an unclosed block as plain text', () => {
    const html = render(md(':::: calcul', '- [1] x')).html
    expect(html).not.toContain('class="calculation"')
    expect(html).toContain(':::: calcul')
  })

  it('keeps the words of every step in the search index', () => {
    const result = render(md('# Exemple', '', calculation))
    expect(result.sections.map((section) => section.text).join(' ')).toContain("L'intérieur est")
  })
})
