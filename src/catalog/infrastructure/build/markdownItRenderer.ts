import hljs from 'highlight.js'
import MarkdownIt from 'markdown-it'
import type Token from 'markdown-it/lib/token.mjs'
import type {
  MarkdownRenderer,
  RenderedCourse,
  RenderWarning,
  TocEntry,
} from '../../application/ports/markdownRenderer'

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
 */
export function createMarkdownItRenderer(): MarkdownRenderer {
  const md = new MarkdownIt({ html: false, linkify: true, typographer: false })

  md.renderer.rules.heading_open = (tokens, index, options, _env, self) => {
    const token = tokens[index]
    const number = token?.meta?.number as string | undefined
    const open = self.renderToken(tokens, index, options)
    return number === undefined ? open : `${open}<span class="heading-number">${number}</span> `
  }
  md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n'
  md.renderer.rules.table_close = () => '</table></div>\n'
  md.renderer.rules.fence = (tokens, index) => renderCodeBlock(md, tokens[index])

  return {
    render(body: string, firstLine = 1): RenderedCourse {
      const tokens = md.parse(body, {})
      const { toc, warnings } = numberHeadings(tokens, firstLine)
      return { html: md.renderer.render(tokens, md.options, {}), toc, warnings }
    },
  }
}

const MAX_HTML_HEADING = 6
const RUN_FLAG = 'run'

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
    const anchor = uniqueAnchor(slugify(text), usedAnchors)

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

function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug === '' ? 'section' : slug
}

function uniqueAnchor(slug: string, used: Set<string>): string {
  let anchor = slug
  for (let suffix = 2; used.has(anchor); suffix++) anchor = `${slug}-${suffix}`
  used.add(anchor)
  return anchor
}
