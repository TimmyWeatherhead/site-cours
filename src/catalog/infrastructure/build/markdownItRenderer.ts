import hljs from 'highlight.js'
import markdownIt, { type MarkdownIt, type Token } from 'markdown-it'
import type {
  ImageReference,
  MarkdownRenderer,
  RenderContext,
  RenderedCourse,
  RenderWarning,
  SectionText,
  TocEntry,
} from '../../application/ports/markdownRenderer.ts'
import { slugify } from '../../domain/slug.ts'
import { demonstrationPlugin } from './markdownItDemonstration.ts'
import { solutionPlugin } from './markdownItSolution.ts'
import { easyReadPlugin } from './markdownItEasyRead.ts'
import { levelTextPlugin } from './markdownItLevelText.ts'
import { calculationPlugin } from './markdownItCalculation.ts'
import { isMathFence, MATH_BLOCK, mathFence, mathPlugin, renderFormulas } from './markdownItMath.ts'
import { linkOfficialSources } from './markdownItOfficialSources.ts'
import type { DiagramLink } from './diagramLinkLayer.ts'
import { isMermaidFence, mermaidFence, type DiagramEnvironment } from './markdownItMermaid.ts'

/**
 * markdown-it implementation of the MarkdownRenderer port.
 *
 * - Raw HTML in the Markdown is escaped (`html: false`).
 * - The course title (front matter) is the page's only h1, so body headings
 *   are shifted one level down: `#` -> h2, `##` -> h3...
 * - Each heading gets a unique anchor and a number computed here ("1.2").
 *   A skipped level (`###` right under `#`) is rendered one level below its
 *   parent and reported as a warning.
 * - Tables are wrapped in a scrollable container for small screens.
 * - Code blocks are highlighted here, at build time, so the browser runs no
 *   highlighting code. Every highlight.js language is available (this code
 *   runs only during the build, so their size does not matter); an unknown
 *   language is shown as plain text. A ```python run block is marked with
 *   data-runnable for the future in-browser execution.
 * - Maths formulas (`$…$`, `$$…$$`, ```math) are rendered with KaTeX here
 *   too (markdownItMath.ts); their LaTeX source is searched like code.
 * - A ```mermaid block becomes a figure whose images are drawn after the
 *   build (markdownItMermaid.ts); each source is added to `diagrams`.
 * - A paragraph made only of `**Solution**` and what follows it, up to the
 *   next heading, become a closed details element (markdownItSolution.ts).
 * - A `::: demonstration` block becomes a closed details element
 *   (markdownItDemonstration.ts).
 * - A `::: facile` block (easy-to-read text) becomes a closed details element
 *   too (markdownItEasyRead.ts).
 * - A `:::: calcul` block becomes a group of steps, each marked with its
 *   detail level (markdownItCalculation.ts).
 * - In the « Programme officiel » line, each official text of the registry
 *   gets a link icon (markdownItOfficialSources.ts).
 * - The plain text of each section (code included) is given for the search
 *   index, the text before the first heading being a section without anchor.
 */
export function createMarkdownItRenderer(
  diagrams: Map<string, string> = new Map(),
  diagramLinks: Map<string, readonly DiagramLink[]> = new Map(),
): MarkdownRenderer {
  const md = markdownIt({ html: false, linkify: true, typographer: false })

  md.renderer.rules.heading_open = (tokens, index, options, _env, self) => {
    const token = tokens[index]
    const number = token?.meta?.number as string | undefined
    const open = self.renderToken(tokens, index, options)
    return number === undefined ? open : `${open}<span class="heading-number">${number}</span> `
  }
  md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n'
  md.renderer.rules.table_close = () => '</table></div>\n'
  md.use(mathPlugin)
  md.use(demonstrationPlugin)
  md.use(easyReadPlugin)
  md.use(levelTextPlugin)
  md.use(calculationPlugin)
  md.use(solutionPlugin)
  md.renderer.rules.fence = (tokens, index, _options, env) => {
    const token = tokens[index]
    if (token && isMathFence(token)) return mathFence(md, token)
    if (token && isMermaidFence(token)) {
      // render() below always passes a DiagramEnvironment as the env.
      return mermaidFence(md, token, diagrams, diagramLinks, env as DiagramEnvironment)
    }
    return renderCodeBlock(md, token)
  }

  return {
    render(body: string, firstLine = 1, context: RenderContext = {}): RenderedCourse {
      const tokens = md.parse(body, {})
      const { toc, warnings } = numberHeadings(tokens, firstLine)
      const targets = rewriteTargets(tokens, firstLine, context)
      const mathWarnings = renderFormulas(md, tokens, firstLine)
      const sourceWarnings =
        context.officialSources === undefined
          ? []
          : linkOfficialSources(md, tokens, context.officialSources, firstLine)
      const diagramWarnings: RenderWarning[] = []
      const environment: DiagramEnvironment = { context, warnings: diagramWarnings, firstLine }
      const html = md.renderer.render(tokens, md.options, environment)
      return {
        html,
        toc,
        sections: sectionTexts(tokens),
        images: targets.images,
        warnings: [
          ...warnings,
          ...targets.warnings,
          ...mathWarnings,
          ...sourceWarnings,
          ...diagramWarnings,
        ].sort((a, b) => a.line - b.line),
      }
    },
  }
}

const MAX_HTML_HEADING = 6
/** The word after `python` that makes a code block runnable in the page. */
export const RUN_FLAG = 'run'

function renderCodeBlock(md: MarkdownIt, token: Token | undefined): string {
  const [language = '', ...flags] = (token?.info ?? '').trim().split(/\s+/)
  const code = token?.content ?? ''
  const runnable = flags.includes(RUN_FLAG)
    ? ` data-runnable="${md.utils.escapeHtml(language)}"`
    : ''

  let classes = ''
  let html = md.utils.escapeHtml(code)
  if (language !== '') {
    const known = hljs.getLanguage(language) !== undefined
    classes = ` class="${known ? 'hljs ' : ''}language-${md.utils.escapeHtml(language)}"`
    if (known) html = hljs.highlight(code, { language, ignoreIllegals: true }).value
  }
  return `<pre${runnable}><code${classes}>${html}</code></pre>\n`
}

function numberHeadings(tokens: Token[], firstLine: number) {
  const toc: TocEntry[] = []
  const warnings: RenderWarning[] = []
  const counters: number[] = []
  const usedAnchors = new Set<string>()

  tokens.forEach((token, index) => {
    if (token.type !== 'heading_open') return
    const text = plainText(tokens[index + 1])
    const written = Number(token.tag.slice(1))
    const depth = Math.min(written, counters.length + 1)
    if (depth < written) {
      warnings.push({
        code: 'heading-level-skip',
        line: firstLine + (token.map?.[0] ?? 0),
        detail: text,
      })
    }

    counters.length = depth
    counters[depth - 1] = (counters[depth - 1] ?? 0) + 1
    const number = counters.join('.')
    const anchor = uniqueAnchor(anchorOf(text), usedAnchors)

    token.tag = `h${Math.min(depth + 1, MAX_HTML_HEADING)}`
    const close = tokens.slice(index).find((t) => t.type === 'heading_close')
    if (close) close.tag = token.tag
    token.attrSet('id', anchor)
    token.meta = { number }
    toc.push({ number, anchor, text, depth })
  })

  return { toc, warnings }
}

/** Text of an inline token without its Markdown markers (`code`, **bold**...). */
function plainText(inline: Token | undefined): string {
  return (inline?.children ?? [])
    .filter((child) => child.type === 'text' || child.type === 'code_inline')
    .map((child) => child.content)
    .join('')
    .trim()
}

/** Plain text of every section, split at the headings (after numberHeadings). */
function sectionTexts(tokens: Token[]): SectionText[] {
  const sections: {
    anchor: string | null
    heading: string | null
    parts: string[]
    code: string[]
  }[] = [{ anchor: null, heading: null, parts: [], code: [] }]
  tokens.forEach((token, index) => {
    const current = sections[sections.length - 1]
    if (token.type === 'heading_open') {
      sections.push({
        anchor: attributeText(token.attrGet('id')),
        heading: plainText(tokens[index + 1]),
        parts: [],
        code: [],
      })
    } else if (token.type === 'inline' && tokens[index - 1]?.type !== 'heading_open') {
      current?.parts.push(inlineText(token))
    } else if (token.type === 'fence' || token.type === 'code_block' || token.type === MATH_BLOCK) {
      current?.code.push(token.content)
    }
  })
  const oneLine = (parts: string[]) => parts.join(' ').replace(/\s+/g, ' ').trim()
  return sections
    .map(({ anchor, heading, parts, code }) => ({
      anchor,
      heading,
      text: oneLine(parts),
      code: oneLine(code),
    }))
    .filter((section) => section.anchor !== null || section.text !== '' || section.code !== '')
}

/** Whole text of an inline token: words, inline code, and a space for each line break. */
function inlineText(inline: Token): string {
  return (inline.children ?? [])
    .map((child) =>
      child.type === 'softbreak' || child.type === 'hardbreak'
        ? ' '
        : child.type === 'text' || child.type === 'code_inline'
          ? child.content
          : '',
    )
    .join('')
}

/** Anchor of a heading; a heading with no letter or digit gets `section`. */
function anchorOf(text: string): string {
  return slugify(text) || 'section'
}

function uniqueAnchor(slug: string, used: Set<string>): string {
  let anchor = slug
  for (let suffix = 2; used.has(anchor); suffix++) anchor = `${slug}-${suffix}`
  used.add(anchor)
  return anchor
}

/** Rewrites image sources and link targets in place, as the context asks. */
function rewriteTargets(tokens: Token[], firstLine: number, context: RenderContext) {
  const images: ImageReference[] = []
  const warnings: RenderWarning[] = []

  for (const inline of tokens) {
    if (inline.type !== 'inline') continue
    const line = firstLine + (inline.map?.[0] ?? 0)
    for (const child of inline.children ?? []) {
      if (child.type === 'image') {
        const source = String(child.attrGet('src') ?? '')
        if (child.content.trim() === '') {
          warnings.push({ code: 'empty-alt-text', line, detail: source })
        }
        const published = context.resolveImage?.(source)
        if (published !== undefined) {
          child.attrSet('src', published)
          images.push({ source, line })
        }
      } else if (child.type === 'link_open') {
        const href = String(child.attrGet('href') ?? '')
        const target = context.resolveLink?.(href)
        if (target === 'unresolved') warnings.push({ code: 'unresolved-link', line, detail: href })
        else if (target !== undefined) child.attrSet('href', target)
      }
    }
  }
  return { images, warnings }
}

/** An attribute of a token as text (markdown-it 15 also allows numbers). */
function attributeText(value: string | number | null): string | null {
  return value === null ? null : String(value)
}
