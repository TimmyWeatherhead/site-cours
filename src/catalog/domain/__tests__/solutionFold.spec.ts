import { describe, expect, it } from 'vitest'
import {
  countSolutionLines,
  foldedLabel,
  isSolutionLabel,
  solutionsState,
} from '../solutionFold.ts'

describe('isSolutionLabel', () => {
  it('knows the two ways a course writes the label', () => {
    expect(isSolutionLabel('Solution')).toBe(true)
    expect(isSolutionLabel('Solution.')).toBe(true)
  })

  it('ignores the spaces around the label', () => {
    expect(isSolutionLabel('  Solution ')).toBe(true)
  })

  it('refuses any other text', () => {
    expect(isSolutionLabel('Solutions')).toBe(false)
    expect(isSolutionLabel('Solution de l’exercice')).toBe(false)
    expect(isSolutionLabel('solution')).toBe(false)
    expect(isSolutionLabel('')).toBe(false)
  })
})

describe('countSolutionLines', () => {
  it('counts the written lines, not the blank ones', () => {
    expect(countSolutionLines(['Une étape.', '', '$$', 'x = 1', '$$', '   '])).toBe(4)
  })

  it('gives zero for an empty solution', () => {
    expect(countSolutionLines([])).toBe(0)
    expect(countSolutionLines(['', ' '])).toBe(0)
  })
})

describe('foldedLabel', () => {
  it('says how many lines are folded', () => {
    expect(foldedLabel(14)).toBe('14 lignes repliées')
  })

  it('writes one line in the singular', () => {
    expect(foldedLabel(1)).toBe('1 ligne repliée')
  })
})

describe('solutionsState', () => {
  it('reads hidden when no solution is open', () => {
    expect(solutionsState(0, 3)).toBe('hidden')
  })

  it('reads shown when every solution is open', () => {
    expect(solutionsState(3, 3)).toBe('shown')
  })

  it('reads mixed when only some are open', () => {
    expect(solutionsState(1, 3)).toBe('mixed')
  })
})
