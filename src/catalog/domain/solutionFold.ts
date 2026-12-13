/**
 * The solution of an exercise, folded until the reader opens it: which
 * paragraph opens it and what the closed fold says.
 */
import { FOLDED_LINE, SOLUTION_LABELS } from './solutionRules.ts'

/** The text in bold of a paragraph that opens a solution. */
export function isSolutionLabel(text: string): boolean {
  return SOLUTION_LABELS.includes(text.trim())
}

/** Lines written in the course for the solution, blank lines left out. */
export function countSolutionLines(sourceLines: readonly string[]): number {
  return sourceLines.filter((line) => line.trim() !== '').length
}

/** What the closed fold says: « 14 lignes repliées ». */
export function foldedLabel(lines: number): string {
  return `${lines} ${lines === 1 ? FOLDED_LINE.one : FOLDED_LINE.many}`
}

/** All the solutions of a page folded, all open, or some of each. */
export type SolutionsState = 'hidden' | 'shown' | 'mixed'

export function solutionsState(open: number, total: number): SolutionsState {
  if (open === 0) return 'hidden'
  return open === total ? 'shown' : 'mixed'
}
