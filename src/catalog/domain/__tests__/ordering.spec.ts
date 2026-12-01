import { describe, expect, it } from 'vitest'
import { compareByOrderThenName, type Orderable } from '../ordering.ts'

const item = (id: string, name: string, order?: number): Orderable => ({ id, name, order })
const sortedIds = (items: Orderable[]) => [...items].sort(compareByOrderThenName).map((i) => i.id)

describe('compareByOrderThenName', () => {
  it('sorts by ascending order first', () => {
    expect(sortedIds([item('b', 'B', 2), item('a', 'A', 10), item('c', 'C', 1)])).toEqual([
      'c',
      'b',
      'a',
    ])
  })

  it('puts items without order after the ordered ones', () => {
    expect(sortedIds([item('free', 'Aaa'), item('ranked', 'Zzz', 5)])).toEqual(['ranked', 'free'])
  })

  it('sorts by name, in French alphabetical order, when orders are equal or missing', () => {
    expect(
      sortedIds([item('m', 'Modélisation'), item('e', 'Électricité'), item('a', 'Algèbre')]),
    ).toEqual(['a', 'e', 'm'])
  })

  it('ignores case and compares numbers in names by value', () => {
    expect(sortedIds([item('10', 'chapitre 10'), item('2', 'Chapitre 2')])).toEqual(['2', '10'])
  })

  it('falls back on the id so that the result never depends on the input order', () => {
    const twins = [item('y', 'Même nom', 1), item('x', 'Même nom', 1)]
    expect(sortedIds(twins)).toEqual(['x', 'y'])
    expect(sortedIds([...twins].reverse())).toEqual(['x', 'y'])
  })
})
