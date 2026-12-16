import { describe, expect, it } from 'vitest'
import {
  allCoursesBranch,
  chapterBranch,
  foldBranch,
  foldingOnArrival,
  gradeBranch,
  isOpen,
  parseLastUnfolded,
  revealBranch,
  serializeLastUnfolded,
  subjectBranch,
  unfoldBranch,
} from '../menuFolding.ts'

const maths = subjectBranch('maths')
const fil1 = chapterBranch('maths', 'fil-1')
const fil2 = chapterBranch('maths', 'fil-2')
const all = allCoursesBranch('maths')
const bac1 = gradeBranch('maths', 'bac-1')
const info = subjectBranch('informatique')

describe('foldingOnArrival', () => {
  it('unfolds the branch of the page being read, and nothing under it', () => {
    const folding = foldingOnArrival(fil1, [])
    expect(isOpen(folding, maths)).toBe(true)
    expect(isOpen(folding, fil1)).toBe(true)
    expect(isOpen(folding, fil2)).toBe(false)
    expect(isOpen(folding, all)).toBe(false)
  })

  it('also unfolds the last branch the visitor unfolded', () => {
    const folding = foldingOnArrival(fil1, bac1)
    expect(isOpen(folding, all)).toBe(true)
    expect(isOpen(folding, bac1)).toBe(true)
    expect(isOpen(folding, info)).toBe(false)
  })

  it('keeps everything folded on a page outside the subjects', () => {
    const folding = foldingOnArrival(undefined, [])
    expect(isOpen(folding, maths)).toBe(false)
  })
})

describe('unfoldBranch', () => {
  it('opens one level only: the chapters of an unfolded subject stay folded', () => {
    const folding = unfoldBranch(foldingOnArrival(undefined, []), maths)
    expect(isOpen(folding, maths)).toBe(true)
    expect(isOpen(folding, fil1)).toBe(false)
    expect(isOpen(folding, all)).toBe(false)
  })

  it('remembers the branch as the last one unfolded', () => {
    const folding = unfoldBranch(foldingOnArrival(undefined, []), bac1)
    expect(folding.lastUnfolded).toEqual(bac1)
  })

  it('leaves the other open branches open', () => {
    const folding = unfoldBranch(foldingOnArrival(fil1, []), info)
    expect(isOpen(folding, fil1)).toBe(true)
    expect(isOpen(folding, info)).toBe(true)
  })
})

describe('foldBranch', () => {
  it('folds the branch and every level under it', () => {
    let folding = unfoldBranch(foldingOnArrival(fil1, []), bac1)
    folding = foldBranch(folding, maths)
    expect(isOpen(folding, maths)).toBe(false)
    folding = unfoldBranch(folding, maths)
    expect(isOpen(folding, fil1)).toBe(false)
    expect(isOpen(folding, all)).toBe(false)
    expect(isOpen(folding, bac1)).toBe(false)
  })

  it('brings the last unfolded branch back to the level above the folded one', () => {
    const folding = foldBranch(unfoldBranch(foldingOnArrival(undefined, []), bac1), all)
    expect(folding.lastUnfolded).toEqual(maths)
  })

  it('keeps the last unfolded branch when another one is folded', () => {
    const folding = foldBranch(unfoldBranch(foldingOnArrival(fil1, []), bac1), fil1)
    expect(folding.lastUnfolded).toEqual(bac1)
  })
})

describe('revealBranch', () => {
  it('unfolds the branch of a new page without changing the last one unfolded', () => {
    const start = unfoldBranch(foldingOnArrival(undefined, []), info)
    const folding = revealBranch(start, fil2)
    expect(isOpen(folding, fil2)).toBe(true)
    expect(isOpen(folding, info)).toBe(true)
    expect(folding.lastUnfolded).toEqual(info)
  })
})

describe('saved last unfolded branch', () => {
  it('reads back what was saved', () => {
    expect(parseLastUnfolded(serializeLastUnfolded(bac1))).toEqual(bac1)
  })

  it('reads nothing from a missing, broken or foreign save', () => {
    expect(parseLastUnfolded(null)).toEqual([])
    expect(parseLastUnfolded('{')).toEqual([])
    expect(parseLastUnfolded('{"version":99,"branch":["subject:maths"]}')).toEqual([])
    expect(parseLastUnfolded('{"version":1,"branch":[1,2]}')).toEqual([])
  })
})
