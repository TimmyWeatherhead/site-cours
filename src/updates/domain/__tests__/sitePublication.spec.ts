import { changesBetween, readPublication } from 'nouveautes/publication'
import { describe, expect, it } from 'vitest'
import { toPublication } from '../sitePublication.ts'

const courses = [
  { id: 'maths/a', title: 'A', updatedAt: '2026-12-01', path: false },
  { id: 'maths/parcours/b', title: 'B', updatedAt: null, path: true },
]
const first = toPublication({ builtAt: '2026-12-06T10:00:00Z', commit: 'abc', courses })

describe('toPublication', () => {
  it('lists the courses and the paths, in a form the component reads', () => {
    expect(first.items.map(({ type }) => type)).toEqual(['course', 'path'])
    expect(readPublication(JSON.parse(JSON.stringify(first)))).toEqual(first)
  })

  it('grows with each build, and changes nothing by itself', () => {
    const second = toPublication({ builtAt: '2026-12-07T10:00:00Z', commit: 'abc', courses })
    expect(second.version).toBeGreaterThan(first.version)
    expect(changesBetween(first, second).count).toBe(0)
  })
})
