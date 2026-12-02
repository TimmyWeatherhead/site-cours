import { describe, expect, it } from 'vitest'
import { goldenSpiral } from '../goldenSpiral.ts'

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9

describe('goldenSpiral', () => {
  const spiral = goldenSpiral(8)

  it('lays squares whose sides follow the Fibonacci sequence', () => {
    expect(spiral.squares.map((square) => square.size)).toEqual([1, 1, 2, 3, 5, 8, 13, 21])
  })

  it('tiles a golden rectangle of 21 by 34 without overlap', () => {
    expect([spiral.box.width, spiral.box.height].sort((a, b) => a - b)).toEqual([21, 34])
    const area = spiral.squares.reduce((sum, square) => sum + square.size ** 2, 0)
    expect(area).toBe(21 * 34)
    for (const square of spiral.squares) {
      expect(square.x).toBeGreaterThanOrEqual(spiral.box.x)
      expect(square.y).toBeGreaterThanOrEqual(spiral.box.y)
      expect(square.x + square.size).toBeLessThanOrEqual(spiral.box.x + spiral.box.width)
      expect(square.y + square.size).toBeLessThanOrEqual(spiral.box.y + spiral.box.height)
    }
  })

  it('draws one quarter circle per square, each starting where the last one ended', () => {
    expect(spiral.arcs).toHaveLength(8)
    spiral.arcs.forEach((arc, index) => {
      const square = spiral.squares[index]!
      expect(arc.radius).toBe(square.size)
      expect(
        close(Math.hypot(arc.from.x - arc.center.x, arc.from.y - arc.center.y), arc.radius),
      ).toBe(true)
      expect(close(Math.hypot(arc.to.x - arc.center.x, arc.to.y - arc.center.y), arc.radius)).toBe(
        true,
      )
    })
    for (let index = 1; index < spiral.arcs.length; index += 1) {
      expect(spiral.arcs[index]!.from).toEqual(spiral.arcs[index - 1]!.to)
    }
  })

  it('turns always the same way, so the curve is one spiral', () => {
    const sweeps = new Set(spiral.arcs.map((arc) => arc.sweep))
    expect(sweeps.size).toBe(1)
  })

  it('writes the whole curve as one SVG path', () => {
    expect(spiral.path.startsWith('M')).toBe(true)
    expect(spiral.path.match(/A/g)).toHaveLength(8)
  })

  it('finds the eye of the spiral inside its two smallest squares', () => {
    const [first, second] = spiral.squares
    const left = Math.min(first!.x, second!.x)
    const top = Math.min(first!.y, second!.y)
    const right = Math.max(first!.x + 1, second!.x + 1)
    const bottom = Math.max(first!.y + 1, second!.y + 1)
    expect(spiral.eye.x).toBeGreaterThan(left)
    expect(spiral.eye.x).toBeLessThan(right)
    expect(spiral.eye.y).toBeGreaterThan(top)
    expect(spiral.eye.y).toBeLessThan(bottom)
  })
})
