import { describe, expect, it } from 'vitest'
import type { CourseSummaryDocument } from '../contentDocuments.ts'
import { findNeighbours } from '../neighbours.ts'

const course = (name: string): CourseSummaryDocument => ({
  id: `informatique/python/${name}`,
  title: name.toUpperCase(),
  summary: null,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/informatique/python/${name}.json`,
})
const [a, b, c, d] = [course('a'), course('b'), course('c'), course('d')]

describe('findNeighbours', () => {
  it('gives the previous and next courses of the chapter, then the others in chapter order', () => {
    expect(findNeighbours([a, b, c, d], c.id)).toEqual({ previous: b, next: d, others: [a] })
  })

  it('has no previous course for the first one and no next course for the last one', () => {
    expect(findNeighbours([a, b, c], a.id)).toEqual({ previous: null, next: b, others: [c] })
    expect(findNeighbours([a, b, c], c.id)).toEqual({ previous: b, next: null, others: [a] })
  })

  it('has nothing for the only course of a chapter', () => {
    expect(findNeighbours([a], a.id)).toEqual({ previous: null, next: null, others: [] })
  })
})
