/**
 * A `::: <keyword>` block of a course that becomes a closed `<details>`
 * element (or a `<div>`), so raw HTML can stay forbidden in the courses. The inside is
 * ordinary Markdown: its formulas are rendered and its words are searched
 * like the rest of the section. Used by the step-by-step demonstrations
 * (markdownItDemonstration.ts) and the easy-to-read text
 * (markdownItEasyRead.ts).
 */
import type { MarkdownIt, StateBlock } from 'markdown-it'

const MARKER = ':::'

export interface DetailsBlock {
  /** The word after `:::` in the course, part of the content contract. */
  readonly keyword: string
  /** The opening tag and its summary, from the words written after the keyword. */
  readonly open: (title: string, escape: (text: string) => string) => string
  /** Each line of the block stays a line (a soft line break becomes a <br>). */
  readonly keepLines?: boolean
  /** The element written, `details` unless said (a `div` is always open). */
  readonly tag?: 'details' | 'div'
}

function lineText(state: StateBlock, line: number): string {
  const start = (state.bMarks[line] ?? 0) + (state.tShift[line] ?? 0)
  return state.src.slice(start, state.eMarks[line]).trim()
}

export function detailsBlockPlugin(md: MarkdownIt, block: DetailsBlock): void {
  const openToken = `${block.keyword}_open`
  const closeToken = `${block.keyword}_close`
  const tag = block.tag ?? 'details'

  function rule(state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean {
    const [marker, keyword, ...title] = lineText(state, startLine).split(/\s+/)
    if (marker !== MARKER || keyword !== block.keyword) return false
    let closing = startLine + 1
    while (closing < endLine && lineText(state, closing) !== MARKER) closing += 1
    if (closing >= endLine) return false
    if (silent) return true

    const open = state.push(openToken, tag, 1)
    open.block = true
    open.info = title.join(' ')
    open.map = [startLine, closing + 1]
    const oldParent = state.parentType
    const oldLineMax = state.lineMax
    state.parentType = 'blockquote'
    state.lineMax = closing
    state.md.block.tokenize(state, startLine + 1, closing)
    state.parentType = oldParent
    state.lineMax = oldLineMax
    const close = state.push(closeToken, tag, -1)
    close.block = true
    state.line = closing + 1
    return true
  }

  md.block.ruler.before('fence', block.keyword, rule, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })
  if (block.keepLines === true) {
    md.core.ruler.push(`${block.keyword}_lines`, (state) => {
      let depth = 0
      for (const token of state.tokens) {
        if (token.type === openToken) depth += 1
        else if (token.type === closeToken) depth -= 1
        else if (depth > 0 && token.type === 'inline') {
          for (const child of token.children ?? []) {
            if (child.type === 'softbreak') child.type = 'hardbreak'
          }
        }
      }
    })
  }
  md.renderer.rules[openToken] = (tokens, index) =>
    block.open(tokens[index]?.info ?? '', (text) => md.utils.escapeHtml(text))
  md.renderer.rules[closeToken] = () => `</${tag}>\n`
}
