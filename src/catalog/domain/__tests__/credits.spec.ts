import { describe, expect, it } from 'vitest'
import type { FrontMatterValue } from '../frontMatter.ts'
import { readCredits } from '../credits.ts'

const fields = (entries: Record<string, FrontMatterValue>) => new Map(Object.entries(entries))

describe('readCredits', () => {
  it('reads the author and the licence of the courses', () => {
    const result = readCredits(fields({ auteur: 'Timmy Weatherhead', licence: 'CC BY-SA 4.0' }))
    expect(result.credits).toEqual({ author: 'Timmy Weatherhead', licence: 'CC BY-SA 4.0' })
    expect(result.warnings).toEqual([])
  })

  it('reads nothing, without warning, when the fields are absent', () => {
    expect(readCredits(fields({ nom: 'Cours' }))).toEqual({ credits: {}, warnings: [] })
  })

  it('ignores a list given as author or licence, with a warning', () => {
    const result = readCredits(fields({ auteur: ['A', 'B'], licence: 'CC BY 4.0' }))
    expect(result.credits).toEqual({ licence: 'CC BY 4.0' })
    expect(result.warnings).toEqual([{ code: 'invalid-value', detail: 'auteur' }])
  })
})
