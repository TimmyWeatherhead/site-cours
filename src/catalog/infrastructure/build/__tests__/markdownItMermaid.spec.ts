import { describe, expect, it } from 'vitest'
import { linkLayerPlaceholder } from '../diagramLinkLayer.ts'
import { diagramAlt, diagramFile, diagramId } from '../markdownItMermaid.ts'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { labelWords, mermaidConfig, moveArrowTip } from '../mermaidDiagrams.ts'

const SOURCE = 'classDiagram\n  accTitle: Héritage\n  Animal <|-- Chat\n'

describe('Mermaid diagrams', () => {
  it('turns a ```mermaid block into a figure with one image per theme and its source', () => {
    const diagrams = new Map<string, string>()
    const { html } = createMarkdownItRenderer(diagrams).render(`\`\`\`mermaid\n${SOURCE}\`\`\`\n`)
    const id = diagramId(SOURCE)
    expect([...diagrams]).toEqual([[id, SOURCE]])
    expect(html).toContain(`<figure class="diagram" data-diagram="${id}">`)
    expect(html).toContain(`src="media/diagrams/${id}-dark.svg" alt="Héritage"`)
    expect(html).toContain(`src="media/diagrams/${id}-light.svg" alt="Héritage"`)
    expect(html).toContain('<div class="diagram-code" hidden><pre><code class="language-mermaid">')
    expect(html).toContain('Animal &lt;|-- Chat')
  })

  it('makes the boxes of a diagram clickable: links resolved like the text, a mark where they go', () => {
    const diagrams = new Map<string, string>()
    const links = new Map<string, readonly { node: string; href: string }[]>()
    const source =
      'flowchart TB\n  N11["P1.11"]\n  click N11 href "../algo.md"\n  click N2 href "../perdu.md"\n'
    const { html, warnings } = createMarkdownItRenderer(diagrams, links).render(
      `\`\`\`mermaid\n${source}\`\`\`\n`,
      1,
      { resolveLink: (href) => (href === '../algo.md' ? '/cours/maths/algo' : 'unresolved') },
    )
    const id = diagramId(source)
    expect(diagrams.get(id)).not.toContain('click')
    expect(links.get(id)).toEqual([{ node: 'N11', href: '/cours/maths/algo' }])
    expect(html).toContain(`<div class="diagram-canvas">`)
    expect(html).toContain(linkLayerPlaceholder(id))
    expect(warnings).toEqual([{ code: 'unresolved-link', line: 1, detail: '../perdu.md' }])
  })

  it('keeps the same files for the same diagram', () => {
    expect(diagramId(SOURCE)).toBe(diagramId(`${SOURCE}\n\n`))
    expect(diagramId(SOURCE)).not.toBe(diagramId('flowchart LR\n  A --> B'))
    expect(diagramFile('abc', 'light')).toBe('media/diagrams/abc-light.svg')
  })

  it('reads out the title and the description written in the diagram, else « Schéma »', () => {
    expect(diagramAlt('flowchart LR\n A --> B')).toBe('Schéma')
    expect(diagramAlt('flowchart LR\n accTitle: Cycle\n accDescr: de vie\n A --> B')).toBe(
      'Cycle : de vie',
    )
  })

  it('finds the words of the labels, so that a box is never narrower than its longest word', () => {
    const source =
      'flowchart TB\n  subgraph APP["«package» application"]\n    S["Service<br/>RecordIntervention"]\n  end\n  S -->|dépend de| D[Durée]\n'
    expect(labelWords(source)).toEqual([
      '«package»',
      'application',
      'Service',
      'RecordIntervention',
      'dépend',
      'de',
      'Durée',
    ])
    expect(labelWords('flowchart LR\n  A --> B')).toEqual([])
  })

  it('moves the last stretch of an arrow to the place where its tip must arrive', () => {
    expect(moveArrowTip('M9,0L9,5Q9,8 6,8L4,8Q2,8 2,10L2,20', true, 3)).toBe(
      'M9,0L9,5Q9,8 6,8L4,8Q3,8 3,10L3,20',
    )
    expect(moveArrowTip('M0,9L5,9Q8,9 8,6L8,4Q8,2 10,2L20,2', false, 3)).toBe(
      'M0,9L5,9Q8,9 8,6L8,4Q8,3 10,3L20,3',
    )
  })

  it('fills the UML bars and discs with the colour of the text, in each theme', () => {
    expect(mermaidConfig('light').themeCSS).toContain('fill: #1d1f23')
    expect(mermaidConfig('dark').themeCSS).toContain('fill: #e6e6e6')
    expect(mermaidConfig('light').themeCSS).toContain('circle.state-start')
  })

  it('draws in the colours of each theme, with labels an image can show', () => {
    expect(mermaidConfig('dark').themeVariables.primaryBorderColor).toBe('#7cb7ff')
    expect(mermaidConfig('light').themeVariables.primaryBorderColor).toBe('#0b5cad')
    expect(mermaidConfig('dark').htmlLabels).toBe(false)
    expect(mermaidConfig('dark').securityLevel).toBe('strict')
  })
})
