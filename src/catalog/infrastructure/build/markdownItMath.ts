/**
 * Maths formulas in the courses (point 1), rendered with KaTeX at build time
 * so the browser runs no maths code:
 *
 * - `$a \neq 0$` in a paragraph: a formula in the text. The opening `$` is
 *   not followed by a space, the closing one is not preceded by a space nor
 *   followed by a digit, so « 5 $ et 10 $ » stays text; `\$` is a dollar.
 * - `$$` … `$$` on lines of their own (or `$$ … $$` on one line), or a
 *   ```math fence: a formula on its own, in a `.math-block` frame that keeps
 *   its LaTeX source for the « Copier LaTeX » button.
 *
 * The site forbids inline style attributes (CSP `style-src 'self'`), and
 * KaTeX sizes its boxes with them: each `style` becomes `data-style`, which
 * the course page applies through the CSSOM (mathStyles.ts). A formula KaTeX
 * cannot read is shown as its source, with an `invalid-math` warning.
 */
import katex from 'katex'
import type MarkdownIt from 'markdown-it'
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs'
import type StateInline from 'markdown-it/lib/rules_inline/state_inline.mjs'
import type Token from 'markdown-it/lib/token.mjs'
import type { RenderWarning } from '../../application/ports/markdownRenderer.ts'

export const MATH_INLINE = 'math_inline'
export const MATH_BLOCK = 'math_block'
const DOLLAR = 0x24
const BACKSLASH = 0x5c
const DELIMITER = '$$'

const isSpace = (code: number) => code === 0x20 || code === 0x09 || code === 0x0a
const isDigit = (code: number) => code >= 0x30 && code <= 0x39

function mathInline(state: StateInline, silent: boolean): boolean {
  const { src, pos, posMax } = state
  if (src.charCodeAt(pos) !== DOLLAR || src.charCodeAt(pos + 1) === DOLLAR) return false
  if (pos + 1 >= posMax || isSpace(src.charCodeAt(pos + 1))) return false
  let end = pos + 1
  for (;;) {
    end = src.indexOf('$', end)
    if (end < 0 || end >= posMax) return false
    if (src.charCodeAt(end - 1) !== BACKSLASH) break
    end += 1
  }
  if (isSpace(src.charCodeAt(end - 1)) || isDigit(src.charCodeAt(end + 1))) return false
  if (!silent) {
    const token = state.push(MATH_INLINE, 'math', 0)
    token.content = src.slice(pos + 1, end)
    token.markup = '$'
  }
  state.pos = end + 1
  return true
}

function mathBlock(state: StateBlock, startLine: number, endLine: number, silent: boolean) {
  const lineText = (line: number) =>
    state.src.slice(state.bMarks[line]! + state.tShift[line]!, state.eMarks[line]!).trim()
  const first = lineText(startLine)
  if (state.sCount[startLine]! - state.blkIndent >= 4 || !first.startsWith(DELIMITER)) return false

  let content: string
  let nextLine = startLine + 1
  if (first.length > 2 * DELIMITER.length && first.endsWith(DELIMITER)) {
    content = first.slice(DELIMITER.length, -DELIMITER.length)
  } else {
    const lines = [first.slice(DELIMITER.length)]
    let closed = false
    for (; nextLine < endLine; nextLine += 1) {
      const text = lineText(nextLine)
      if (text.endsWith(DELIMITER)) {
        lines.push(text.slice(0, -DELIMITER.length))
        nextLine += 1
        closed = true
        break
      }
      lines.push(text)
    }
    if (!closed) return false
    content = lines.join('\n')
  }
  if (silent) return true
  const token = state.push(MATH_BLOCK, 'math', 0)
  token.block = true
  token.content = content.trim()
  token.markup = DELIMITER
  token.map = [startLine, nextLine]
  state.line = nextLine
  return true
}

export function mathPlugin(md: MarkdownIt): void {
  md.inline.ruler.after('escape', MATH_INLINE, mathInline)
  md.block.ruler.before('fence', MATH_BLOCK, mathBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })
  md.renderer.rules[MATH_INLINE] = (tokens, index) => tokens[index]?.meta?.html ?? ''
  md.renderer.rules[MATH_BLOCK] = (tokens, index) => mathBlockHtml(md, tokens[index]!)
}

/** A ```math fence is a formula on its own too. */
export function mathFence(md: MarkdownIt, token: Token): string {
  return mathBlockHtml(md, token)
}

function mathBlockHtml(md: MarkdownIt, token: Token): string {
  const tex = md.utils.escapeHtml(token.content.trim())
  const html = (token.meta?.html as string | undefined) ?? ''
  return `<div class="math-block" data-tex="${tex}">${html}</div>\n`
}

/**
 * Renders every formula of the parsed course, before the HTML is written, so
 * a formula KaTeX cannot read gets its line in the warnings.
 */
export function renderFormulas(
  md: MarkdownIt,
  tokens: Token[],
  firstLine: number,
): RenderWarning[] {
  const warnings: RenderWarning[] = []
  const render = (token: Token, displayMode: boolean, line: number) => {
    try {
      const html = katex.renderToString(token.content, {
        displayMode,
        throwOnError: true,
        output: 'htmlAndMathml',
        strict: 'ignore',
      })
      token.meta = { ...token.meta, html: withoutStyleAttributes(html) }
    } catch (error) {
      const reason = error instanceof Error ? error.message.replace(/^KaTeX parse error: /, '') : ''
      warnings.push({ code: 'invalid-math', line, detail: `${token.content} (${reason})` })
      token.meta = {
        ...token.meta,
        html: `<code class="math-error">${md.utils.escapeHtml(token.content)}</code>`,
      }
    }
  }
  for (const token of tokens) {
    const line = firstLine + (token.map?.[0] ?? 0)
    if (token.type === MATH_BLOCK || (token.type === 'fence' && isMathFence(token))) {
      render(token, true, line)
    } else if (token.type === 'inline') {
      for (const child of token.children ?? []) {
        if (child.type === MATH_INLINE) render(child, false, line)
      }
    }
  }
  return warnings
}

export const isMathFence = (token: Token) => token.info.trim().split(/\s+/)[0] === 'math'

/** KaTeX writes only `style="…"` attributes; they become `data-style="…"`. */
export function withoutStyleAttributes(html: string): string {
  return html.replace(/ style="/g, ' data-style="')
}
