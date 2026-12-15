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
import type { MarkdownIt, Token } from 'markdown-it'
import type { RenderContext, RenderWarning } from '../../application/ports/markdownRenderer.ts'
import {
  diagramLinks,
  linkLayerPlaceholder,
  withoutLinks,
  type DiagramLink,
} from './diagramLinkLayer.ts'

export const DIAGRAM_FOLDER = 'media/diagrams'
export const DIAGRAM_THEMES = ['dark', 'light'] as const
export type DiagramTheme = (typeof DIAGRAM_THEMES)[number]

const DEFAULT_ALT = 'Schéma'

/** The language of a fence that holds a diagram. */
export const MERMAID_FENCE = 'mermaid'

export function isMermaidFence(token: Token): boolean {
  return token.info.trim().split(/\s+/)[0] === MERMAID_FENCE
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

/** What the figure of a diagram needs from the page being rendered. */
export type DiagramEnvironment = {
  readonly context?: RenderContext
  readonly warnings?: RenderWarning[]
  readonly firstLine?: number
}

/**
 * The figure of one diagram; its source is added to `diagrams` (id → source
 * to draw), the list of the images to draw, and its clickable boxes, with
 * their links resolved like those of the text, to `links` (diagramLinkLayer.ts).
 */
export function mermaidFence(
  md: MarkdownIt,
  token: Token,
  diagrams: Map<string, string>,
  links: Map<string, readonly DiagramLink[]> = new Map(),
  environment: DiagramEnvironment = {},
): string {
  const source = token.content
  const id = diagramId(source)
  diagrams.set(id, withoutLinks(source))
  const resolved = resolveLinks(diagramLinks(source), token, environment)
  if (resolved.length > 0) links.set(id, resolved)
  const alt = md.utils.escapeHtml(diagramAlt(source))
  const images = DIAGRAM_THEMES.map(
    (theme) =>
      `<img class="diagram-image diagram-${theme}" src="${diagramFile(id, theme)}" alt="${alt}" loading="lazy">`,
  ).join('')
  const canvas =
    resolved.length > 0
      ? `<div class="diagram-canvas">${images}${linkLayerPlaceholder(id)}</div>`
      : images
  return (
    `<figure class="diagram" data-diagram="${id}">${canvas}` +
    `<div class="diagram-code" hidden><pre><code class="language-mermaid">${md.utils.escapeHtml(source)}</code></pre></div>` +
    `</figure>\n`
  )
}

/** The links of the boxes, as the page resolves them; a link to nowhere is reported. */
function resolveLinks(
  links: readonly DiagramLink[],
  token: Token,
  { context, warnings, firstLine = 1 }: DiagramEnvironment,
): DiagramLink[] {
  const line = firstLine + (token.map?.[0] ?? 0)
  return links.flatMap((link) => {
    const target = context?.resolveLink?.(link.href)
    if (target === 'unresolved') {
      warnings?.push({ code: 'unresolved-link', line, detail: link.href })
      return []
    }
    return [{ node: link.node, href: target ?? link.href }]
  })
}
