import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DETAIL_RANK,
  DETAIL_LEVELS,
  detailLevelName,
  isStepShown,
  lessDetail,
  moreDetail,
  parseDetailRank,
} from '../calculationDetail.ts'

describe('detail of the calculations', () => {
  it('goes from the result alone to every step, in that order', () => {
    expect(DETAIL_LEVELS.map((level) => level.name)).toEqual([
      'Résultat seul',
      'Étapes clés',
      'Détaillé',
      'Toutes les étapes',
    ])
    expect(DETAIL_LEVELS.map((level) => level.rank)).toEqual([1, 2, 3, 4])
  })

  it('shows the detailed calculations until the reader chooses', () => {
    expect(detailLevelName(DEFAULT_DETAIL_RANK)).toBe('Détaillé')
  })

  it('shows a step whose level is at most the chosen one', () => {
    expect(isStepShown(1, 1)).toBe(true)
    expect(isStepShown(2, 1)).toBe(false)
    expect(isStepShown(3, 3)).toBe(true)
    expect(isStepShown(4, 3)).toBe(false)
  })

  it('always shows a step without level', () => {
    expect(isStepShown(undefined, 1)).toBe(true)
  })

  it('adds or removes one level, within the scale', () => {
    expect(moreDetail(2)).toBe(3)
    expect(moreDetail(4)).toBe(4)
    expect(lessDetail(2)).toBe(1)
    expect(lessDetail(1)).toBe(1)
  })

  it('reads a level written in a page or kept in the browser, known levels only', () => {
    expect(parseDetailRank('2')).toBe(2)
    expect(parseDetailRank('9')).toBeUndefined()
    expect(parseDetailRank('deux')).toBeUndefined()
    expect(parseDetailRank(null)).toBeUndefined()
    expect(parseDetailRank(undefined)).toBeUndefined()
  })
})
