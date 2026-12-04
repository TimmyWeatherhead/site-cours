/**
 * Mermaid diagrams (point 2, card B chosen on 2026-12-04): a ```mermaid
 * block becomes a figure holding two images of the diagram, one per theme,
 * drawn once at build time (mermaidDiagrams.ts) under
 * `media/diagrams/<id>-dark.svg` and `-light.svg`, and its source, hidden
 * until « Code » is pressed. An image never runs anything in the page, so
 * the security policy stays as strict as it is; the diagrams are read
 * offline like any other image. The id is a hash of the source: a diagram
 * unchanged keeps its files.
 */
import { createHash } from 'node:crypto'
import type MarkdownIt from 'markdown-it'
import type Token from 'markdown-it/lib/token.mjs'

export const DIAGRAM_FOLDER = 'media/diagrams'
export const DIAGRAM_THEMES = ['dark', 'light'] as const
export type DiagramTheme = (typeof DIAGRAM_THEMES)[number]

const DEFAULT_ALT = 'Schéma'

export function isMermaidFence(token: Token): boolean {
  return token.info.trim().split(/\s+/)[0] === 'mermaid'
}

export function diagramId(source: string): string {
  return createHash('sha256').update(source.trim()).digest('hex').slice(0, 16)
}

export function diagramFile(id: string, theme: DiagramTheme): string {
  return `${DIAGRAM_FOLDER}/${id}-${theme}.svg`
}

/** The text read out for the diagram: its `accTitle` and `accDescr`, if written. */
export function diagramAlt(source: string): string {
  const title = /^\s*accTitle\s*:\s*(.+)$/m.exec(source)?.[1]?.trim()
  const description = /^\s*accDescr\s*:\s*(.+)$/m.exec(source)?.[1]?.trim()
  return [title ?? DEFAULT_ALT, description].filter(Boolean).join(' : ')
}

/**
 * The figure of one diagram; its source is added to `diagrams` (id → source),
 * the list of the images to draw.
 */
export function mermaidFence(md: MarkdownIt, token: Token, diagrams: Map<string, string>): string {
  const source = token.content
  const id = diagramId(source)
  diagrams.set(id, source)
  const alt = md.utils.escapeHtml(diagramAlt(source))
  const images = DIAGRAM_THEMES.map(
    (theme) =>
      `<img class="diagram-image diagram-${theme}" src="${diagramFile(id, theme)}" alt="${alt}" loading="lazy">`,
  ).join('')
  return (
    `<figure class="diagram" data-diagram="${id}">${images}` +
    `<div class="diagram-code" hidden><pre><code class="language-mermaid">${md.utils.escapeHtml(source)}</code></pre></div>` +
    `</figure>\n`
  )
}
