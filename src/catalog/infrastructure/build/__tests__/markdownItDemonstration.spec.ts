import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { DEMONSTRATION_SUMMARY } from '../markdownItDemonstration.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string) => createMarkdownItRenderer().render(body)

describe('markdownItDemonstration', () => {
  it('turns a ::: demonstration block into a closed details element', () => {
    const html = render(md('::: demonstration', 'Une **étape**.', ':::')).html
    expect(html).toBe(
      `<details class="demonstration"><summary>${DEMONSTRATION_SUMMARY}</summary>\n` +
        '<p>Une <strong>étape</strong>.</p>\n</details>\n',
    )
  })

  it('uses the words written after the keyword as the summary', () => {
    const html = render(md('::: demonstration Calcul de la réaction', 'Texte.', ':::')).html
    expect(html).toContain('<summary>Démonstration : Calcul de la réaction</summary>')
  })

  it('escapes the summary', () => {
    const html = render(md('::: demonstration R <P', 'x', ':::')).html
    expect(html).toContain('<summary>Démonstration : R &lt;P</summary>')
  })

  it('renders the formulas written inside the block', () => {
    const html = render(md('::: demonstration', '$$', 'R = P', '$$', ':::')).html
    expect(html).toContain('class="katex')
    expect(html.indexOf('katex')).toBeLessThan(html.indexOf('</details>'))
  })

  it('keeps the text of the block in the search index', () => {
    const result = render(md('# Exemple', '', '::: demonstration', 'Mot caché.', ':::'))
    expect(result.sections.map((section) => section.text).join(' ')).toContain('Mot caché.')
  })

  it('leaves an unclosed block as plain text', () => {
    const html = render(md('::: demonstration', 'Texte.')).html
    expect(html).not.toContain('<details')
    expect(html).toContain('::: demonstration')
  })

  it('ignores another keyword', () => {
    expect(render(md('::: note', 'x', ':::')).html).not.toContain('<details')
  })
})
