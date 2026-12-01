import { describe, expect, it } from 'vitest'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'

const md = (...lines: string[]) => lines.join('\n')
const render = (body: string, firstLine?: number) =>
  createMarkdownItRenderer().render(body, firstLine)

describe('markdownItRenderer', () => {
  it('renders plain Markdown to HTML', () => {
    const result = render('Du **gras** et un [lien](https://example.org).')
    expect(result.html).toBe(
      '<p>Du <strong>gras</strong> et un <a href="https://example.org">lien</a>.</p>\n',
    )
    expect(result.toc).toEqual([])
    expect(result.warnings).toEqual([])
  })

  it('escapes raw HTML instead of rendering it', () => {
    expect(render('<script>alert(1)</script>').html).toContain('&lt;script&gt;')
  })

  it('shifts headings one level down, so the course title stays the only h1', () => {
    const html = render(md('# Introduction', '', '## Vocabulaire')).html
    expect(html).toContain('<h2 id="introduction">')
    expect(html).toContain('<h3 id="vocabulaire">')
    expect(html).not.toContain('<h1')
  })

  it('numbers the headings and puts the number in the heading and in the table of contents', () => {
    const result = render(md('# Un', '## Un-un', '## Un-deux', '# Deux', '## Deux-un'))
    expect(result.toc.map((entry) => [entry.number, entry.text, entry.depth])).toEqual([
      ['1', 'Un', 1],
      ['1.1', 'Un-un', 2],
      ['1.2', 'Un-deux', 2],
      ['2', 'Deux', 1],
      ['2.1', 'Deux-un', 2],
    ])
    expect(result.html).toContain(
      '<h3 id="un-deux"><span class="heading-number">1.2</span> Un-deux</h3>',
    )
  })

  it('builds readable anchors without accents or punctuation', () => {
    const [entry] = render("# Qu'est-ce que la POO ?").toc
    expect(entry?.anchor).toBe('qu-est-ce-que-la-poo')
  })

  it('makes anchors unique within the page', () => {
    const anchors = render(md('# Exemple', '# Exemple', '# Exemple')).toc.map((e) => e.anchor)
    expect(anchors).toEqual(['exemple', 'exemple-2', 'exemple-3'])
  })

  it('never reuses an anchor, even when a heading looks like a numbered duplicate', () => {
    const anchors = render(md('# Exemple 2', '# Exemple', '# Exemple')).toc.map((e) => e.anchor)
    expect(anchors).toEqual(['exemple-2', 'exemple', 'exemple-3'])
  })

  it('uses the plain text of a heading that contains inline code', () => {
    const result = render('# La méthode `__init__`')
    expect(result.toc[0]?.text).toBe('La méthode __init__')
    expect(result.toc[0]?.anchor).toBe('la-methode-init')
    expect(result.html).toContain('<code>__init__</code>')
  })

  it('warns about a skipped heading level and renders it one level below its parent', () => {
    const result = render(md('# Patterns', '', '### Strategy'), 8)
    expect(result.warnings).toEqual([{ code: 'heading-level-skip', line: 10, detail: 'Strategy' }])
    expect(result.toc[1]).toMatchObject({ number: '1.1', depth: 2 })
    expect(result.html).toContain('<h3 id="strategy">')
  })

  it('wraps tables so that they can scroll horizontally on small screens', () => {
    const html = render(md('| a | b |', '| - | - |', '| 1 | 2 |')).html
    expect(html.startsWith('<div class="table-scroll"><table>')).toBe(true)
    expect(html.trimEnd().endsWith('</table></div>')).toBe(true)
  })

  describe('code blocks', () => {
    it('highlights a known language at build time, with the language as a class', () => {
      const html = render(md('```python', 'def f():', '    return 1', '```')).html
      expect(html).toContain('<pre><code class="hljs language-python">')
      expect(html).toContain('<span class="hljs-keyword">def</span>')
    })

    it('escapes and keeps a language unknown to the highlighter without colouring it', () => {
      const html = render(md('```plantuml', 'A -> B : <msg>', '```')).html
      expect(html).toBe(
        '<pre><code class="language-plantuml">A -&gt; B : &lt;msg&gt;\n</code></pre>\n',
      )
    })

    it('marks a "run" block as runnable, for the future in-browser execution', () => {
      const html = render(md('```python run', 'print(1)', '```')).html
      expect(html).toContain('<pre data-runnable="python"><code class="hljs language-python">')
    })

    it('renders a block without language as plain text', () => {
      expect(render(md('```', 'x < y', '```')).html).toBe('<pre><code>x &lt; y\n</code></pre>\n')
    })
  })

  describe('images and links', () => {
    const context = {
      resolveImage: (source: string) =>
        source.startsWith('http') ? undefined : `media/info/python/${source.split('/').pop()}`,
      resolveLink: (href: string) =>
        href === 'autre.md'
          ? '/cours/info/python/autre'
          : href === 'absent.md'
            ? ('unresolved' as const)
            : undefined,
    }
    const renderWith = (body: string, firstLine = 1) =>
      createMarkdownItRenderer().render(body, firstLine, context)

    it('rewrites a local image and lists it with its line', () => {
      const result = renderWith(md('# A', '', '![Une classe](./img/poo-classe.svg)'), 5)
      expect(result.html).toContain('<img src="media/info/python/poo-classe.svg" alt="Une classe">')
      expect(result.images).toEqual([{ source: './img/poo-classe.svg', line: 7 }])
      expect(result.warnings).toEqual([])
    })

    it('leaves an external image as it is and does not list it', () => {
      const result = renderWith('![Logo](https://x.org/logo.png)')
      expect(result.html).toContain('src="https://x.org/logo.png"')
      expect(result.images).toEqual([])
    })

    it('warns about an image without alternative text', () => {
      const result = renderWith(md('Texte', '', '![](./img/a.svg)'))
      expect(result.warnings).toEqual([{ code: 'empty-alt-text', line: 3, detail: './img/a.svg' }])
    })

    it('rewrites a link to another course and warns about a link to a missing one', () => {
      const result = renderWith(
        md('[Autre](autre.md) et [absent](absent.md) et [web](https://x.org)'),
      )
      expect(result.html).toContain('<a href="/cours/info/python/autre">Autre</a>')
      expect(result.html).toContain('<a href="absent.md">absent</a>')
      expect(result.html).toContain('<a href="https://x.org">web</a>')
      expect(result.warnings).toEqual([{ code: 'unresolved-link', line: 1, detail: 'absent.md' }])
    })

    it('lists no images and changes no links without a context', () => {
      const result = render('![a](./img/a.svg) [b](b.md)')
      expect(result.images).toEqual([])
      expect(result.html).toContain('src="./img/a.svg"')
      expect(result.html).toContain('href="b.md"')
    })
  })

  it('gives the plain text of each section apart from its code, for the search index', () => {
    const result = render(
      md(
        'Avant le **premier** titre.',
        '',
        '# Les `classes`',
        '',
        'Une [classe](https://example.org) regroupe des données.',
        '',
        '```python',
        'class Animal:',
        '    pass',
        '```',
        '',
        '## Attributs',
        '',
        '| Terme | Sens |',
        '| --- | --- |',
        '| attribut | une donnée |',
      ),
    )
    expect(result.sections).toEqual([
      { anchor: null, heading: null, text: 'Avant le premier titre.', code: '' },
      {
        anchor: 'les-classes',
        heading: 'Les classes',
        text: 'Une classe regroupe des données.',
        code: 'class Animal: pass',
      },
      {
        anchor: 'attributs',
        heading: 'Attributs',
        text: 'Terme Sens attribut une donnée',
        code: '',
      },
    ])
  })

  it('gives no section before the first heading when the course starts with one', () => {
    expect(render(md('# Un', '', 'Texte.')).sections).toEqual([
      { anchor: 'un', heading: 'Un', text: 'Texte.', code: '' },
    ])
  })
})
