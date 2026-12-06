/**
 * Detail of the calculations (asked by Timmy on 2026-12-06): a literal
 * calculation written step by step, each step tagged with its detail level.
 * In the Markdown:
 *
 *     :::: calcul Optional title
 *     - [3] An intermediate step, with $formulas$…
 *     - [1] The result.
 *     ::::
 *
 * becomes a `<div class="calculation" role="group">` holding the list of
 * steps, each `<li data-detail="3">` with its level taken out of its text;
 * the course page shows the steps up to the level chosen by the reader
 * (src/reading/ui/calculationDetail.ts). Four colons, so that a calculation
 * can sit inside a `::: demonstration`, which ends at the first `:::` line.
 */
import type { MarkdownIt, StateBlock, StateCore, Token } from 'markdown-it'

export const CALCULATION_KEYWORD = 'calcul'
export const CALCULATION_LABEL = 'Calcul'
const MARKER = '::::'
const OPEN_TOKEN = 'calculation_open'
const CLOSE_TOKEN = 'calculation_close'
/** `[3] …` at the start of a step: its detail level. */
const STEP_LEVEL = /^\[(\d+)\]\s*/
export const DETAIL_ATTRIBUTE = 'data-detail'

function lineText(state: StateBlock, line: number): string {
  const start = (state.bMarks[line] ?? 0) + (state.tShift[line] ?? 0)
  return state.src.slice(start, state.eMarks[line]).trim()
}

function calculationRule(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
): boolean {
  const [marker, keyword, ...title] = lineText(state, startLine).split(/\s+/)
  if (marker !== MARKER || keyword !== CALCULATION_KEYWORD) return false
  let closing = startLine + 1
  while (closing < endLine && lineText(state, closing) !== MARKER) closing += 1
  if (closing >= endLine) return false
  if (silent) return true

  const open = state.push(OPEN_TOKEN, 'div', 1)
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
  const close = state.push(CLOSE_TOKEN, 'div', -1)
  close.block = true
  state.line = closing + 1
  return true
}

/** Each item of the outer list of a calculation gets its level, taken out of its text. */
function tagSteps(state: StateCore): void {
  const tokens = state.tokens
  let calculationLevel: number | undefined
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] as Token
    if (token.type === OPEN_TOKEN) calculationLevel = token.level + 1
    else if (token.type === CLOSE_TOKEN) calculationLevel = undefined
    else if (token.type === 'list_item_open' && token.level === (calculationLevel ?? -1) + 1) {
      tagStep(tokens, index)
    }
  }
}

function tagStep(tokens: Token[], itemIndex: number): void {
  const item = tokens[itemIndex] as Token
  const paragraph = tokens[itemIndex + 1]
  const inline = tokens[itemIndex + 2]
  if (paragraph?.type !== 'paragraph_open' || inline?.type !== 'inline') return
  const level = STEP_LEVEL.exec(inline.content)
  if (level === null) return
  item.attrSet(DETAIL_ATTRIBUTE, level[1] as string)
  inline.content = inline.content.slice(level[0].length)
  // A step made only of a display formula: its line « [1] » leaves no empty paragraph.
  if (inline.content === '') tokens.splice(itemIndex + 1, 3)
}

export function calculationPlugin(md: MarkdownIt): void {
  md.block.ruler.before('fence', CALCULATION_KEYWORD, calculationRule, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })
  md.core.ruler.after('block', CALCULATION_KEYWORD, tagSteps)
  md.renderer.rules[OPEN_TOKEN] = (tokens, index) => {
    const title = tokens[index]?.info ?? ''
    const label = title === '' ? CALCULATION_LABEL : `${CALCULATION_LABEL} : ${title}`
    return `<div class="calculation" role="group" aria-label="${md.utils.escapeHtml(label)}">\n`
  }
  md.renderer.rules[CLOSE_TOKEN] = () => '</div>\n'
}
