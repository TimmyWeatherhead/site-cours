import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { EASY_READ_SUMMARY } from '../markdownItEasyRead.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string) => createMarkdownItRenderer().render(body)

describe('markdownItEasyRead', () => {
  it('turns a ::: facile block into a closed details element in French', () => {
    const html = render(md('::: facile', 'Un nombre est un **point**.', ':::')).html
    expect(html).toBe(
      `<details class="easy-read" lang="fr"><summary>${EASY_READ_SUMMARY}</summary>\n` +
        '<p>Un nombre est un <strong>point</strong>.</p>\n</details>\n',
    )
  })

  it('keeps one sentence per line, as the easy-to-read guides ask', () => {
    const html = render(md('::: facile', 'Une idée.', 'Une autre idée.', ':::')).html
    expect(html).toContain('<p>Une idée.<br>\nUne autre idée.</p>')
  })

  it('leaves the line breaks of the rest of the course as they are', () => {
    expect(render(md('Une idée.', 'La suite.')).html).toBe('<p>Une idée.\nLa suite.</p>\n')
  })

  it('renders the formulas and lists written inside the block', () => {
    const html = render(
      md('::: facile', 'On écrit $z = a + ib$.', '- On **multiplie**.', ':::'),
    ).html
    expect(html).toContain('class="katex')
    expect(html).toContain('<li>On <strong>multiplie</strong>.</li>')
  })

  it('keeps the easy text in the search index', () => {
    const result = render(md('# Exemple', '', '::: facile', 'Mot facile.', ':::'))
    expect(result.sections.map((section) => section.text).join(' ')).toContain('Mot facile.')
  })

  it('leaves an unclosed block as plain text', () => {
    const html = render(md('::: facile', 'Texte.')).html
    expect(html).not.toContain('<details')
  })

  it('does not change the step-by-step demonstrations', () => {
    const html = render(md('::: demonstration', 'x', ':::', '', '::: facile', 'y', ':::')).html
    expect(html).toContain('<details class="demonstration">')
    expect(html).toContain('<details class="easy-read" lang="fr">')
  })
})
