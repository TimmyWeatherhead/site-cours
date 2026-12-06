/**
 * Step-by-step demonstrations (asked by Timmy on 2026-12-06): the handwritten
 * calculation of an exercise, next to its Python check, that the reader opens
 * or hides. In the Markdown:
 *
 *     ::: demonstration Optional title
 *     Steps, with $formulas$…
 *     :::
 *
 * becomes a closed `<details class="demonstration">`, so raw HTML can stay
 * forbidden in the courses. The inside is ordinary Markdown: its formulas
 * are rendered and its words are searched like the rest of the section.
 */
import type { MarkdownIt, StateBlock } from 'markdown-it'

export const DEMONSTRATION_KEYWORD = 'demonstration'
export const DEMONSTRATION_SUMMARY = 'Démonstration pas à pas'
const TITLED_SUMMARY_PREFIX = 'Démonstration : '
const MARKER = ':::'
const OPEN_TOKEN = 'demonstration_open'
const CLOSE_TOKEN = 'demonstration_close'

function lineText(state: StateBlock, line: number): string {
  const start = (state.bMarks[line] ?? 0) + (state.tShift[line] ?? 0)
  return state.src.slice(start, state.eMarks[line]).trim()
}

function demonstrationRule(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
): boolean {
  const opening = lineText(state, startLine)
  const [marker, keyword, ...title] = opening.split(/\s+/)
  if (marker !== MARKER || keyword !== DEMONSTRATION_KEYWORD) return false
  let closing = startLine + 1
  while (closing < endLine && lineText(state, closing) !== MARKER) closing += 1
  if (closing >= endLine) return false
  if (silent) return true

  const open = state.push(OPEN_TOKEN, 'details', 1)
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
  const close = state.push(CLOSE_TOKEN, 'details', -1)
  close.block = true
  state.line = closing + 1
  return true
}

export function demonstrationPlugin(md: MarkdownIt): void {
  md.block.ruler.before('fence', DEMONSTRATION_KEYWORD, demonstrationRule, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })
  md.renderer.rules[OPEN_TOKEN] = (tokens, index) => {
    const title = tokens[index]?.info ?? ''
    const summary = title === '' ? DEMONSTRATION_SUMMARY : `${TITLED_SUMMARY_PREFIX}${title}`
    return `<details class="demonstration"><summary>${md.utils.escapeHtml(summary)}</summary>\n`
  }
  md.renderer.rules[CLOSE_TOKEN] = () => '</details>\n'
}
