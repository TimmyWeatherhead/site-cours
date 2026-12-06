/**
 * Clickable boxes of a Mermaid diagram (Timmy, 2026-12-06: « pouvoir cliquer
 * sur les cases »). A course writes, in its diagram, Mermaid's own line
 * `click <box> href "<link>"`. The diagram is drawn as an image, which cannot
 * hold links, so the build lays over it a transparent SVG layer of the same
 * size, with one link per box: plain attributes, no script and no inline
 * style, so the security policy stays as strict as it is. The layer is known
 * only once the diagram is drawn: the page gets a mark first, replaced by the
 * layer after the drawing (or removed when nothing could be drawn).
 */

/** A box of the diagram and the link it leads to. */
export interface DiagramLink {
  readonly node: string
  readonly href: string
}

/** A box of the drawing, in the units of its viewBox, with the text it shows. */
export interface DiagramBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly label: string
}

export interface DiagramLayout {
  readonly width: number
  readonly height: number
  readonly boxes: Readonly<Record<string, DiagramBox>>
}

/** `click N11 href "url"` or `click N11 "url"`, with an optional tooltip after. */
const CLICK_LINE = /^\s*click\s+(\S+)\s+(?:href\s+)?"([^"]+)".*$/

export function diagramLinks(source: string): DiagramLink[] {
  return source.split('\n').flatMap((line) => {
    const match = CLICK_LINE.exec(line)
    return match?.[1] && match[2] ? [{ node: match[1], href: match[2] }] : []
  })
}

/** The source to draw: the « click » lines are carried by the link layer. */
export function withoutLinks(source: string): string {
  return source
    .split('\n')
    .filter((line) => !CLICK_LINE.test(line))
    .join('\n')
}

export function linkLayerPlaceholder(id: string): string {
  return `<!--diagram-links:${id}-->`
}

const PLACEHOLDER = /<!--diagram-links:([\w-]+)-->/g

function escapeAttribute(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Rounds a coordinate to a tenth of a unit, enough for a box. */
function unit(value: number): string {
  return String(Math.round(value * 10) / 10)
}

export function linkLayerSvg(layout: DiagramLayout, links: readonly DiagramLink[]): string {
  const anchors = links.flatMap((link) => {
    const box = layout.boxes[link.node]
    if (box === undefined) return []
    const label = escapeAttribute(box.label)
    return [
      `<a href="${escapeAttribute(link.href)}" aria-label="${label}">` +
        `<title>${label}</title>` +
        `<rect x="${unit(box.x)}" y="${unit(box.y)}" width="${unit(box.width)}" height="${unit(box.height)}" rx="4"/>` +
        `</a>`,
    ]
  })
  return (
    `<svg class="diagram-links" viewBox="0 0 ${unit(layout.width)} ${unit(layout.height)}" ` +
    `preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${anchors.join('')}</svg>`
  )
}

/**
 * Puts each layer in place of its mark in a written page (a JSON text), and
 * removes the marks of the diagrams that got no layer.
 */
export function fillLinkLayers(page: string, layers: ReadonlyMap<string, string>): string {
  return page.replace(PLACEHOLDER, (_mark, id: string) => {
    const layer = layers.get(id)
    return layer === undefined ? '' : JSON.stringify(layer).slice(1, -1)
  })
}
