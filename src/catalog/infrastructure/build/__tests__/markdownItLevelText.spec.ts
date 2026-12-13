import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string) => createMarkdownItRenderer().render(body)

describe('markdownItLevelText', () => {
  it('turns a ::: niveau block into a division that names its year', () => {
    const html = render(md('::: niveau Seconde', 'Une **droite** monte.', ':::')).html
    expect(html).toBe(
      '<div class="level-text" data-grade="Seconde">\n<p>Une <strong>droite</strong> monte.</p>\n</div>\n',
    )
  })

  it('keeps the variants of a passage next to each other', () => {
    const html = render(
      md('::: niveau 3ème', 'Simple.', ':::', '::: niveau BAC+1', 'Précis.', ':::'),
    ).html
    expect(html).toContain('data-grade="3ème">\n<p>Simple.</p>\n</div>\n<div class="level-text"')
  })

  it('escapes the year written in the course', () => {
    const html = render(md('::: niveau <b>', 'Texte.', ':::')).html
    expect(html).toContain('data-grade="&lt;b&gt;"')
  })

  it('renders the formulas written inside a variant', () => {
    const html = render(md('::: niveau Terminale', 'On a $x^2 = 4$.', ':::')).html
    expect(html).toContain('class="katex')
  })

  it('hides the marker that names a zone, from the page and from the search', () => {
    const { html, sections } = render(
      md('<!-- zone-niveau definition : 3ème → Première -->', '::: niveau 3ème', 'Simple.', ':::'),
    )
    expect(html).toBe('<div class="level-text" data-grade="3ème">\n<p>Simple.</p>\n</div>\n')
    expect(JSON.stringify(sections)).not.toContain('zone-niveau')
  })

  it('still shows any other comment written in the text, as text', () => {
    expect(render('<!-- note -->').html).toContain('&lt;!-- note --&gt;')
  })
})
