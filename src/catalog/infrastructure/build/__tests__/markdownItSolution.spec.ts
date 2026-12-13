import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string) => createMarkdownItRenderer().render(body)

describe('markdownItSolution', () => {
  it('folds the solution of an exercise, up to the next heading', () => {
    const html = render(
      md(
        '## Exercice 1',
        '',
        'Énoncé.',
        '',
        '**Solution**',
        '',
        'Étape 1.',
        '',
        'Étape 2.',
        '',
        '## Exercice 2',
      ),
    ).html
    const start = html.indexOf('<details class="solution">')
    expect(start).toBeGreaterThan(html.indexOf('Énoncé.'))
    expect(html.indexOf('Étape 2.')).toBeLessThan(html.indexOf('</details>'))
    expect(html.indexOf('</details>')).toBeLessThan(html.indexOf('Exercice 2'))
    expect(html).not.toContain('<strong>Solution</strong>')
  })

  it('accepts the label written with a full stop', () => {
    expect(render(md('**Solution.**', '', 'Texte.')).html).toContain('<details class="solution">')
  })

  it('says in the summary how many lines are folded', () => {
    const html = render(
      md('**Solution**', '', 'Ligne 1.', 'Ligne 2.', '', 'Ligne 3.', '', '# Suite'),
    ).html
    expect(html).toContain('3 lignes repliées')
    expect(html).toMatch(/<summary>.*solution.*<\/summary>/s)
  })

  it('keeps a demonstration and the formulas inside the solution', () => {
    const html = render(
      md(
        '**Solution**',
        '',
        '$$',
        'R = P',
        '$$',
        '',
        '::: demonstration',
        'Étape.',
        ':::',
        '',
        '# Suite',
      ),
    ).html
    const end = html.lastIndexOf('</details>')
    expect(html.indexOf('katex')).toBeLessThan(end)
    expect(html.indexOf('<details class="demonstration">')).toBeLessThan(end)
    expect(end).toBeLessThan(html.indexOf('Suite'))
  })

  it('ends with the block that holds it', () => {
    const html = render(md('::: facile', '**Solution**', '', 'Dedans.', ':::', '', 'Dehors.')).html
    expect(html.indexOf('Dedans.')).toBeLessThan(html.indexOf('</details>'))
    expect(html.lastIndexOf('</details>')).toBeLessThan(html.indexOf('Dehors.'))
  })

  it('starts a new fold at the next solution', () => {
    const html = render(md('**Solution**', '', 'Un.', '', '**Solution**', '', 'Deux.')).html
    expect(html.match(/<details class="solution">/g)).toHaveLength(2)
  })

  it('leaves a label with nothing after it as it is', () => {
    const html = render(md('**Solution**', '', '# Suite')).html
    expect(html).not.toContain('class="solution"')
    expect(html).toContain('<strong>Solution</strong>')
  })

  it('leaves the word inside a sentence alone', () => {
    const html = render(md('La **Solution** est simple.', '', 'Texte.')).html
    expect(html).not.toContain('class="solution"')
  })

  it('keeps the words of the solution in the search index', () => {
    const result = render(md('# Exercice', '', '**Solution**', '', 'Mot caché.'))
    expect(result.sections.map((section) => section.text).join(' ')).toContain('Mot caché.')
  })

  it('puts one « solutions : masquées / visibles » choice under the section of the exercises', () => {
    const html = render(
      md(
        '# Exercices corrigés',
        '',
        '## Exercice 1',
        '',
        '**Solution**',
        '',
        'Un.',
        '',
        '## Exercice 2',
        '',
        '**Solution**',
        '',
        'Deux.',
      ),
    ).html
    expect(html.match(/class="solutions-toggle"/g)).toHaveLength(1)
    const toggle = html.indexOf('class="solutions-toggle"')
    expect(toggle).toBeGreaterThan(html.indexOf('Exercices corrigés'))
    expect(toggle).toBeLessThan(html.indexOf('Exercice 1'))
    expect(html).toContain('aria-pressed="true" data-solutions="hidden">masquées</button>')
    expect(html).toContain('aria-pressed="false" data-solutions="shown">visibles</button>')
  })

  it('puts the choice under the heading of a solution without exercise heading', () => {
    const html = render(md('# Exemple', '', 'Texte.', '', '**Solution**', '', 'Un.')).html
    const toggle = html.indexOf('class="solutions-toggle"')
    expect(toggle).toBeGreaterThan(html.indexOf('Exemple'))
    expect(toggle).toBeLessThan(html.indexOf('Texte.'))
  })

  it('adds no choice to a course without solution', () => {
    expect(render(md('# Exercices', '', 'Texte.')).html).not.toContain('solutions-toggle')
  })
})
