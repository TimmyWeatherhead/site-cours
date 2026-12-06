import { describe, expect, it } from 'vitest'
import { layeredGraph } from '../layeredGraph.ts'

const step = (id: string, gradeRank: number | null) => ({ id, gradeRank })
const SIZE = { width: 1000, maxPerRow: 3, rowHeight: 60, top: 80, bottom: 40 }

describe('layeredGraph', () => {
  it('puts each school year on its own row, the easiest at the bottom, the job on top', () => {
    const graph = layeredGraph([step('a', 0), step('b', 2), step('c', 2)], SIZE)
    expect(graph.height).toBe(80 + 2 * 60 + 40)
    expect(graph.rows).toEqual([
      { rank: 2, y: 80 + 30 },
      { rank: 0, y: 80 + 60 + 30 },
    ])
    expect(graph.nodes).toEqual([
      { id: 'a', x: 500, y: 170, width: 480 },
      { id: 'b', x: 1000 / 3, y: 110, width: 1000 / 3 - 20 },
      { id: 'c', x: 2000 / 3, y: 110, width: 1000 / 3 - 20 },
    ])
  })

  it('wraps a crowded year on several rows and puts the courses without year on top', () => {
    const graph = layeredGraph(
      [step('a', 1), step('b', 1), step('c', 1), step('d', 1), step('e', null)],
      SIZE,
    )
    expect(graph.rows.map((row) => row.rank)).toEqual([null, 1])
    expect(graph.nodes.find((node) => node.id === 'e')?.y).toBe(110)
    const year = graph.nodes.filter((node) => node.id !== 'e').map((node) => node.y)
    expect(year).toEqual([230, 230, 230, 170])
  })

  it('keeps room on the left for the names of the years', () => {
    const graph = layeredGraph([step('a', 0)], { ...SIZE, left: 100 })
    expect(graph.nodes[0]).toMatchObject({ x: 550, width: 430 })
  })
})
