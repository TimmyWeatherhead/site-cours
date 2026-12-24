import { describe, expect, it } from 'vitest'
import { compareProjects, differenceWithGeneral } from '../projectComparison.ts'
import { smallProjectMap } from './smallProjectMap.ts'

describe('project comparison', () => {
  it('says what a kind of project adds to the general map and takes away', () => {
    const difference = differenceWithGeneral(smallProjectMap, ['scrapping'])
    expect(difference.total).toBe(2)
    expect(difference.added.map(({ id }) => id)).toEqual(['disposal-proof'])
    expect(difference.removed.map(({ id }) => id)).toEqual(['test-report'])
  })

  it('compares every kind, domain by domain', () => {
    const [lifecycle] = compareProjects(smallProjectMap)
    expect(lifecycle?.domain.id).toBe('lifecycle')
    expect(lifecycle?.types.map(({ difference }) => difference.total)).toEqual([2])
  })
})
