/**
 * Solutions of the exercises (asked by Timmy on 2026-12-13): a paragraph
 * made only of `**Solution**` opens the solution, which runs to the next
 * heading, the next solution or the end of the block that holds it. It
 * becomes a closed `<details class="solution">`, folded like code in an
 * editor: « ▸ solution · 14 lignes repliées ». The courses do not change.
 */
import type { MarkdownIt, StateCore, Token } from 'markdown-it'
import { countSolutionLines, foldedLabel, isSolutionLabel } from '../../domain/solutionFold.ts'
import { FOLD_AGAIN, SOLUTION_NAME, SOLUTIONS_CHOICE } from '../../domain/solutionRules.ts'

const OPEN = 'solution_open'
const CLOSE = 'solution_close'
const CHOICE = 'solutions_choice'
/** paragraph_open, inline, paragraph_close. */
const LABEL_TOKENS = 3

function opensSolution(tokens: readonly Token[], index: number): boolean {
  const [open, inline, close] = tokens.slice(index, index + LABEL_TOKENS)
  if (
    open?.type !== 'paragraph_open' ||
    inline?.type !== 'inline' ||
    close?.type !== 'paragraph_close'
  ) {
    return false
  }
  // markdown-it leaves empty text tokens around the bold text.
  const children = (inline.children ?? []).filter(
    (child) => child.type !== 'text' || child.content.trim() !== '',
  )
  return (
    children.length === LABEL_TOKENS &&
    children[0]?.type === 'strong_open' &&
    children[1]?.type === 'text' &&
    children[2]?.type === 'strong_close' &&
    isSolutionLabel(children[1].content)
  )
}

/** Index of the token where the solution opened at `start` stops. */
function endOf(tokens: readonly Token[], start: number): number {
  const level = tokens[start]?.level ?? 0
  let index = start + LABEL_TOKENS
  while (index < tokens.length) {
    const token = tokens[index]
    if (token === undefined || token.level < level || token.type === 'heading_open') break
    if (token.level === level && opensSolution(tokens, index)) break
    index += 1
  }
  return index
}

/** Last source line (excluded) of the blocks between `from` and `to`. */
function lastLine(tokens: readonly Token[], from: number, to: number, fallback: number): number {
  let line = fallback
  for (const token of tokens.slice(from, to)) {
    if (token.map) line = Math.max(line, token.map[1])
  }
  return line
}

/**
 * Index after the heading of the section that holds the solution at
 * `index`: the heading above the exercise heading when there is one
 * (« Exercices corrigés » above « Exercice 1 »), otherwise the nearest one.
 */
function sectionStart(tokens: readonly Token[], index: number): number {
  const headings: number[] = []
  for (let at = index - 1; at >= 0; at -= 1) {
    if (tokens[at]?.type === 'heading_open') headings.push(at)
  }
  const [nearest, ...above] = headings
  if (nearest === undefined) return 0
  const depth = tokens[nearest]?.tag ?? ''
  const parent = above.find((at) => (tokens[at]?.tag ?? '') < depth)
  const heading = parent ?? nearest
  // heading_open, inline, heading_close.
  return heading + LABEL_TOKENS
}

/** Puts the « solutions : masquées / visibles » choice before the first solution. */
function addChoice(state: StateCore): void {
  const tokens = state.tokens
  const first = tokens.findIndex((token) => token.type === OPEN)
  if (first === -1) return
  const choice = new state.Token(CHOICE, 'div', 0)
  choice.block = true
  tokens.splice(sectionStart(tokens, first), 0, choice)
}

function foldSolutions(state: StateCore): void {
  const tokens = state.tokens
  const source = state.src.split('\n')
  let index = 0
  while (index < tokens.length) {
    if (!opensSolution(tokens, index)) {
      index += 1
      continue
    }
    const end = endOf(tokens, index)
    const label = tokens[index]
    if (label === undefined || end === index + LABEL_TOKENS) {
      index += LABEL_TOKENS
      continue
    }
    const first = label.map?.[1] ?? 0
    const lines = countSolutionLines(source.slice(first, lastLine(tokens, index, end, first)))
    const open = new state.Token(OPEN, 'details', 1)
    open.block = true
    open.level = label.level
    open.meta = { lines }
    const close = new state.Token(CLOSE, 'details', -1)
    close.block = true
    close.level = label.level
    tokens.splice(end, 0, close)
    tokens.splice(index, LABEL_TOKENS, open)
    index += 1
  }
  addChoice(state)
}

export function solutionPlugin(md: MarkdownIt): void {
  md.core.ruler.push('solution', foldSolutions)
  md.renderer.rules[OPEN] = (tokens, index) => {
    const lines = (tokens[index]?.meta as { lines: number } | undefined)?.lines ?? 0
    const escape = (text: string) => md.utils.escapeHtml(text)
    return (
      '<details class="solution"><summary>' +
      '<span class="solution-gutter" aria-hidden="true"></span>' +
      `<span class="solution-name">${escape(SOLUTION_NAME)}</span>` +
      `<span class="solution-folded"> · ${escape(foldedLabel(lines))}</span>` +
      `<span class="solution-unfolded"> · ${escape(FOLD_AGAIN)}</span>` +
      '<span class="solution-dash" aria-hidden="true"></span>' +
      '</summary>\n'
    )
  }
  md.renderer.rules[CLOSE] = () => '</details>\n'
  md.renderer.rules[CHOICE] = () => {
    const escape = (text: string) => md.utils.escapeHtml(text)
    const button = (state: 'hidden' | 'shown', pressed: boolean) =>
      `<button type="button" aria-pressed="${pressed}" data-solutions="${state}">` +
      `${escape(SOLUTIONS_CHOICE[state])}</button>`
    return (
      `<div class="solutions-toggle" role="group" aria-label="${escape(SOLUTIONS_CHOICE.label)}">` +
      `<span>${escape(SOLUTIONS_CHOICE.label)}</span>` +
      button('hidden', true) +
      button('shown', false) +
      '</div>\n'
    )
  }
}
