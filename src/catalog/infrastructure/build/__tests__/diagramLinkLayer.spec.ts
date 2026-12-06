import { describe, expect, it } from 'vitest'
import {
  diagramLinks,
  fillLinkLayers,
  linkLayerPlaceholder,
  linkLayerSvg,
  withoutLinks,
} from '../diagramLinkLayer.ts'

const SOURCE = [
  'flowchart TB',
  '  N11["P1.11<br/>Algorithmique"]',
  '  N1["P1.1"] --> N11',
  '  click N11 href "../fil-5-algorithmique/algorithmique-boucles.md"',
  '  click N1 "../fil-1-linearite/proportionnalite-fonctions.md" "Ouvrir le cours"',
].join('\n')

describe('clickable boxes of a Mermaid diagram', () => {
  it('reads the « click » lines of a diagram: which box leads where', () => {
    expect(diagramLinks(SOURCE)).toEqual([
      { node: 'N11', href: '../fil-5-algorithmique/algorithmique-boucles.md' },
      { node: 'N1', href: '../fil-1-linearite/proportionnalite-fonctions.md' },
    ])
    expect(diagramLinks('flowchart LR\n  A --> B')).toEqual([])
  })

  it('draws the diagram without its « click » lines', () => {
    expect(withoutLinks(SOURCE)).not.toContain('click')
    expect(withoutLinks(SOURCE)).toContain('N1["P1.1"] --> N11')
  })

  it('lays one link over each box, in the units of the drawing, named after the box', () => {
    const svg = linkLayerSvg(
      {
        width: 216,
        height: 228,
        boxes: { N11: { x: 10, y: 20, width: 90, height: 40, label: 'P1.11 Algorithmique' } },
      },
      [{ node: 'N11', href: '/site-cours/cours/mathematiques/fil-5/algo' }],
    )
    expect(svg).toContain('<svg class="diagram-links" viewBox="0 0 216 228"')
    expect(svg).toContain(
      '<a href="/site-cours/cours/mathematiques/fil-5/algo" aria-label="P1.11 Algorithmique">',
    )
    expect(svg).toContain('<rect x="10" y="20" width="90" height="40"')
    expect(svg).toContain('<title>P1.11 Algorithmique</title>')
  })

  it('skips a link whose box is not in the drawing, and escapes the texts', () => {
    const svg = linkLayerSvg(
      {
        width: 10,
        height: 10,
        boxes: { A: { x: 0, y: 0, width: 5, height: 5, label: 'a < b & "c"' } },
      },
      [
        { node: 'A', href: '/x?a=1&b=2' },
        { node: 'Missing', href: '/y' },
      ],
    )
    expect(svg).toContain('href="/x?a=1&amp;b=2"')
    expect(svg).toContain('aria-label="a &lt; b &amp; &quot;c&quot;"')
    expect(svg).not.toContain('/y')
  })

  it('puts each layer in place of its mark in a written page, and drops the marks left over', () => {
    const page = JSON.stringify({
      html: `<div>${linkLayerPlaceholder('abc')}</div><p>${linkLayerPlaceholder('zzz')}</p>`,
    })
    const filled = fillLinkLayers(
      page,
      new Map([['abc', '<svg class="diagram-links" viewBox="0 0 1 1"></svg>']]),
    )
    expect(JSON.parse(filled).html).toBe(
      '<div><svg class="diagram-links" viewBox="0 0 1 1"></svg></div><p></p>',
    )
  })
})
