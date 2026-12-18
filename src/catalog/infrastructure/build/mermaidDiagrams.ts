/**
 * Draws the Mermaid diagrams of the courses (markdownItMermaid.ts) as SVG
 * images, one per theme, in the colours of the site. Mermaid needs a
 * browser to measure its text: the Chrome installed on the machine draws
 * them (GitHub's runners have one), or the Chrome or Chromium named in the
 * CHROME_PATH variable. Without a browser nothing is drawn, and the page
 * shows the source of each diagram instead.
 *
 * The text is set in Arial (or its look-alike on Linux): an image cannot use
 * the fonts of the site, and a font found everywhere keeps each label inside
 * its box.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { linkLayerSvg, type DiagramLayout, type DiagramLink } from './diagramLinkLayer.ts'
import { DIAGRAM_THEMES, diagramFile, type DiagramTheme } from './markdownItMermaid.ts'

/** The colours of base.css, for each theme. */
const THEME_COLOURS: Record<DiagramTheme, Record<string, string>> = {
  dark: {
    surface: '#1e2127',
    text: '#e6e6e6',
    muted: '#a8adb7',
    border: '#3a3f48',
    accent: '#7cb7ff',
    violet: '#c792ea',
    note: '#2b394c',
  },
  light: {
    surface: '#f4f5f7',
    text: '#1d1f23',
    muted: '#555b66',
    border: '#d0d4da',
    accent: '#0b5cad',
    violet: '#8b2bb0',
    note: '#e2ebf5',
  },
}

export const DIAGRAM_FONT = 'Arial, Helvetica, "Liberation Sans", sans-serif'

const DIAGRAM_FONT_SIZE = '15px'

/** The width, in pixels, at which the text of a box goes to the next line. */
const LABEL_WIDTH = 120

/**
 * The words written in the labels of a diagram (between brackets, quotes or
 * bars). Mermaid cuts a word wider than its box (« RecordInterventio / n »):
 * the box must be as wide as the longest of them.
 */
export function labelWords(source: string): string[] {
  const labels = source.match(/"[^"]*"|\[[^\]\n]*\]|\([^)\n]*\)|\{[^}\n]*\}|\|[^|\n]*\|/g) ?? []
  const words = labels.flatMap((label) =>
    label
      .replace(/<br\s*\/?>/gi, ' ')
      .split(/[\s"[\](){}|]+/)
      .filter((word) => word !== ''),
  )
  return [...new Set(words)]
}

/**
 * The UML signs drawn in full colour: the bar that splits or joins parallel
 * actions, the first node and the heart of the last one. Mermaid leaves them
 * in the colour of a box: an empty, flattened one.
 */
function umlSigns(theme: DiagramTheme): string {
  const full = [
    '.node > g:not([class]):only-child > path',
    '.node > circle.state-start',
    '.node > g.outer-path:only-child g path',
  ].join(', ')
  const { text } = THEME_COLOURS[theme]
  return `${full} { fill: ${text} !important; stroke: ${text} !important; }`
}

export function mermaidConfig(theme: DiagramTheme) {
  const c = THEME_COLOURS[theme]
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    htmlLabels: false,
    flowchart: { htmlLabels: false, wrappingWidth: LABEL_WIDTH },
    theme: 'base',
    themeCSS: umlSigns(theme),
    fontFamily: DIAGRAM_FONT,
    themeVariables: {
      darkMode: theme === 'dark',
      background: 'transparent',
      fontFamily: DIAGRAM_FONT,
      fontSize: DIAGRAM_FONT_SIZE,
      primaryColor: c.surface,
      primaryTextColor: c.text,
      primaryBorderColor: c.accent,
      secondaryColor: c.surface,
      tertiaryColor: c.surface,
      lineColor: c.violet,
      textColor: c.text,
      mainBkg: c.surface,
      nodeBorder: c.accent,
      clusterBkg: 'transparent',
      clusterBorder: c.border,
      noteBkgColor: c.note,
      noteTextColor: c.text,
      noteBorderColor: c.border,
      actorBkg: c.surface,
      actorBorder: c.accent,
      actorTextColor: c.text,
      signalColor: c.violet,
      signalTextColor: c.text,
      labelBoxBkgColor: c.surface,
      labelTextColor: c.text,
      edgeLabelBackground: c.surface,
    },
  }
}

/**
 * The path of an arrow, its last straight stretch moved sideways so that its
 * tip arrives at `place`: an x when it arrives upright, a y when it arrives
 * flat. Runs in the page: it must not use anything from outside.
 */
export function moveArrowTip(path: string, upright: boolean, place: number): string {
  const points = [...path.matchAll(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g)]
  const side = upright ? 1 : 2
  const last = Number(points[points.length - 1]?.[side])
  let from = path.length
  for (const point of points.reverse()) {
    if (Math.abs(Number(point[side]) - last) > 0.01) break
    from = point.index
  }
  return (
    path.slice(0, from) +
    path
      .slice(from)
      .replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x: string, y: string) =>
        upright ? `${place},${y}` : `${x},${place}`,
      )
  )
}

export interface DiagramProblem {
  readonly id: string
  /** `unreadable`: Mermaid could not read it ; `off-centre`: some text stays off the middle of its shape. */
  readonly kind: 'unreadable' | 'off-centre'
  readonly message: string
}

/**
 * Draws every diagram (id → source) under `outputRoot`, with the text of
 * each box, oval or circle centred in it. Gives the diagrams Mermaid could
 * not read and those whose text stayed off-centre, or `unavailable` when no
 * browser could be started.
 */
export async function drawDiagrams(
  diagrams: ReadonlyMap<string, string>,
  outputRoot: string,
  links: ReadonlyMap<string, readonly DiagramLink[]> = new Map(),
  linkLayers: Map<string, string> = new Map(),
): Promise<DiagramProblem[] | 'unavailable'> {
  if (diagrams.size === 0) return []
  const mermaidScript = createRequire(import.meta.url).resolve('mermaid/dist/mermaid.min.js')
  const executablePath = process.env.CHROME_PATH
  let browser
  try {
    browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
  } catch {
    return 'unavailable'
  }
  const problems: DiagramProblem[] = []
  try {
    const page = await browser.newPage()
    await page.setContent('<!doctype html><html><body></body></html>')
    await page.addScriptTag({ path: mermaidScript })
    await page.addScriptTag({ content: `window.moveArrowTip = ${moveArrowTip.toString()}` })
    for (const theme of DIAGRAM_THEMES) {
      const drawn = await page.evaluate(
        async ([config, entries, linkedIds, font]) => {
          const mermaid = (window as unknown as { mermaid: MermaidApi }).mermaid
          const ruler = document.createElement('canvas').getContext('2d')!
          ruler.font = font
          /** The size, in pixels, of the largest sign without text (a disc). */
          const SMALL_SIGN = 24
          const results: {
            id: string
            svg?: string
            offCentre?: number
            layout?: DrawnLayout
            error?: string
          }[] = []
          for (const [id, source, words] of entries) {
            try {
              // Wide enough for the longest word, so that none is cut in two.
              const longest = Math.max(0, ...words.map((word) => ruler.measureText(word).width))
              const wrappingWidth = Math.max(config.flowchart.wrappingWidth, Math.ceil(longest) + 2)
              mermaid.initialize({ ...config, flowchart: { ...config.flowchart, wrappingWidth } })
              const { svg } = await mermaid.render(`d${id}`, source)
              // An image needs its own size: the one of its drawing.
              const holder = document.createElement('div')
              holder.innerHTML = svg
              const element = holder.querySelector('svg')!
              const box = element.viewBox.baseVal
              element.setAttribute('width', String(Math.ceil(box.width)))
              element.setAttribute('height', String(Math.ceil(box.height)))
              element.removeAttribute('style')
              // The text must sit in the middle of its box, oval or circle:
              // some kinds of diagram place it from its left edge.
              document.body.append(holder)
              centreLabels(element)
              joinArrowTips(element)
              const offCentre = centreLabels(element)
              const layout = linkedIds.includes(id) ? nodeBoxes(element, `d${id}`) : undefined
              holder.remove()
              results.push({ id, svg: element.outerHTML, offCentre, layout })
            } catch (error) {
              results.push({ id, error: error instanceof Error ? error.message : String(error) })
            }
          }
          return results

          /**
           * Moves the label of each single-label shape so that its centre is
           * the one of the shape, and gives how many labels were more than
           * one pixel off before the move. Called twice, the second call
           * checks the first: it must find nothing left to move.
           */
          function centreLabels(svgElement: SVGSVGElement): number {
            const shapes = 'rect.label-container, ellipse, circle, polygon, path.label-container'
            let moved = 0
            // A label of several lines: each line centred on the longest.
            for (const text of svgElement.querySelectorAll<SVGTextElement>('g.node g.label text')) {
              if (getComputedStyle(text).textAnchor === 'middle') continue
              const rows = [...text.querySelectorAll<SVGTSpanElement>('tspan.row')]
              if (rows.length < 2) continue
              const widest = Math.max(...rows.map((row) => row.getComputedTextLength()))
              text.setAttribute('text-anchor', 'middle')
              for (const row of rows) row.setAttribute('x', (widest / 2).toFixed(2))
            }
            for (const node of svgElement.querySelectorAll<SVGGElement>('g.node')) {
              const labels = [...node.children].filter((child) => child.matches('g.label'))
              const shape = [...node.children].find((child) => child.matches(shapes))
              if (labels.length !== 1 || shape === undefined) continue
              const label = labels[0] as SVGGElement
              const scale = (shape as SVGGraphicsElement).getBBox().width
              const shapeBox = shape.getBoundingClientRect()
              const labelBox = label.getBoundingClientRect()
              if (scale === 0 || labelBox.width === 0) continue
              const ratio = shapeBox.width / scale
              const dx =
                (shapeBox.left + shapeBox.width / 2 - (labelBox.left + labelBox.width / 2)) / ratio
              if (Math.abs(dx) <= 1) continue
              moved += 1
              const transform = label.getAttribute('transform') ?? ''
              label.setAttribute('transform', `${transform} translate(${dx.toFixed(2)}, 0)`.trim())
            }
            return moved
          }

          /**
           * Two arrows that reach a small sign (the final disc) a few pixels
           * apart show two tips half on top of each other: both are brought
           * to the middle of the sign, where they make one tip.
           */
          function joinArrowTips(svgElement: SVGSVGElement): void {
            const { moveArrowTip } = window as unknown as {
              moveArrowTip: (path: string, upright: boolean, place: number) => string
            }
            const arrows = [...svgElement.querySelectorAll<SVGPathElement>('path[marker-end]')].map(
              (path) => {
                const length = path.getTotalLength()
                const tip = path.getPointAtLength(length)
                const before = path.getPointAtLength(Math.max(0, length - 1))
                return { path, tip, upright: Math.abs(tip.x - before.x) < 0.01 }
              },
            )
            for (const node of svgElement.querySelectorAll<SVGGElement>('g.node')) {
              const size = node.getBBox()
              if (Math.max(size.width, size.height) > SMALL_SIGN) continue
              const toNode = node.getCTM()
              for (const upright of [true, false]) {
                const reaching = arrows.flatMap((arrow) => {
                  const toArrow = arrow.path.getCTM()
                  if (arrow.upright !== upright || toNode === null || toArrow === null) return []
                  const centre = new DOMPoint(0, 0)
                    .matrixTransform(toNode)
                    .matrixTransform(toArrow.inverse())
                  const distance = Math.hypot(arrow.tip.x - centre.x, arrow.tip.y - centre.y)
                  return distance < SMALL_SIGN ? [{ ...arrow, centre }] : []
                })
                if (reaching.length < 2) continue
                for (const { path, centre } of reaching) {
                  const place = upright ? centre.x : centre.y
                  path.setAttribute('d', moveArrowTip(path.getAttribute('d')!, upright, place))
                }
              }
            }
          }

          /**
           * The box of each node, keyed by the name the source gives it, in
           * the units of the drawing counted from its top left corner.
           */
          function nodeBoxes(svgElement: SVGSVGElement, renderId: string): DrawnLayout {
            const view = svgElement.viewBox.baseVal
            const frame = svgElement.getBoundingClientRect()
            const scale = view.width / frame.width
            const prefix = `${renderId}-flowchart-`
            const boxes: DrawnLayout['boxes'] = {}
            for (const node of svgElement.querySelectorAll<SVGGElement>('g.node')) {
              if (!node.id.startsWith(prefix)) continue
              const name = node.id.slice(prefix.length).replace(/-\d+$/, '')
              const box = node.getBoundingClientRect()
              boxes[name] = {
                x: (box.left - frame.left) * scale,
                y: (box.top - frame.top) * scale,
                width: box.width * scale,
                height: box.height * scale,
                label:
                  [...node.querySelectorAll('tspan.row, tspan.text-outer-tspan')]
                    .map((row) => row.textContent?.trim() ?? '')
                    .filter((text, index, all) => text !== '' && all.indexOf(text) === index)
                    .join(' ') ||
                  (node.textContent ?? '').trim() ||
                  name,
              }
            }
            return { width: view.width, height: view.height, boxes }
          }

          interface DrawnLayout {
            width: number
            height: number
            boxes: Record<
              string,
              { x: number; y: number; width: number; height: number; label: string }
            >
          }

          interface MermaidApi {
            initialize(config: unknown): void
            render(id: string, source: string): Promise<{ svg: string }>
          }
        },
        [
          mermaidConfig(theme),
          [...diagrams].map(([id, source]) => [id, source, labelWords(source)] as const),
          [...links.keys()],
          `${DIAGRAM_FONT_SIZE} ${DIAGRAM_FONT}`,
        ] as const,
      )
      for (const result of drawn) {
        if (result.svg === undefined) {
          if (theme === DIAGRAM_THEMES[0]) {
            problems.push({ id: result.id, kind: 'unreadable', message: result.error ?? '' })
          }
          continue
        }
        if ((result.offCentre ?? 0) > 0) {
          problems.push({
            id: result.id,
            kind: 'off-centre',
            message: `${result.offCentre} texte(s) décentré(s) dans leur forme (thème ${theme})`,
          })
        }
        const boxes = links.get(result.id)
        if (result.layout !== undefined && boxes !== undefined && !linkLayers.has(result.id)) {
          linkLayers.set(result.id, linkLayerSvg(result.layout as DiagramLayout, boxes))
        }
        const target = resolve(outputRoot, diagramFile(result.id, theme))
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, `<?xml version="1.0" encoding="UTF-8"?>\n${result.svg}\n`, 'utf8')
      }
    }
  } finally {
    await browser.close()
  }
  return problems
}
