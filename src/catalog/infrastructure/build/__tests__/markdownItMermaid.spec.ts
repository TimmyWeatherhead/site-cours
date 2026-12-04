import { describe, expect, it } from 'vitest'
import { diagramAlt, diagramFile, diagramId } from '../markdownItMermaid.ts'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'
import { mermaidConfig } from '../mermaidDiagrams.ts'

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

  it('draws in the colours of each theme, with labels an image can show', () => {
    expect(mermaidConfig('dark').themeVariables.primaryBorderColor).toBe('#7cb7ff')
    expect(mermaidConfig('light').themeVariables.primaryBorderColor).toBe('#0b5cad')
    expect(mermaidConfig('dark').htmlLabels).toBe(false)
    expect(mermaidConfig('dark').securityLevel).toBe('strict')
  })
})
