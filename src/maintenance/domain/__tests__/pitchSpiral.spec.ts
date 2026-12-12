import { describe, expect, it } from 'vitest'
import { GOLDEN_RATIO, spiralPoint, type SpiralShape } from '../pitchSpiral.ts'

const shape: SpiralShape = { lowestMidi: 36, highestMidi: 96, quarterTurns: 6 }
const quarter = (shape.highestMidi - shape.lowestMidi) / shape.quarterTurns

describe('spiralPoint, on the golden spiral', () => {
  it('puts the highest note at the given radius, at the top', () => {
    const point = spiralPoint(96, shape, 300)
    expect(point.radius).toBeCloseTo(300, 9)
  })

  it('moves a higher note further from the centre', () => {
    for (let midi = 36; midi < 96; midi++)
      expect(spiralPoint(midi + 1, shape, 1).radius).toBeGreaterThan(
        spiralPoint(midi, shape, 1).radius,
      )
  })

  it('multiplies the distance to the centre by φ at each quarter turn, like the Fibonacci snail', () => {
    const a = spiralPoint(60, shape, 1)
    const b = spiralPoint(60 + quarter, shape, 1)
    expect(b.radius / a.radius).toBeCloseTo(GOLDEN_RATIO, 9)
    expect(b.angle - a.angle).toBeCloseTo(Math.PI / 2, 9)
  })

  it('turns clockwise on screen as the note goes up', () => {
    const a = spiralPoint(60, shape, 1)
    const b = spiralPoint(61, shape, 1)
    expect(b.angle).toBeGreaterThan(a.angle)
    expect(a.x).toBeCloseTo(a.radius * Math.cos(a.angle), 9)
    expect(a.y).toBeCloseTo(a.radius * Math.sin(a.angle), 9)
  })

  it('turns the whole spiral by the given angle', () => {
    const still = spiralPoint(70, shape, 1)
    const turned = spiralPoint(70, shape, 1, 0.5)
    expect(turned.angle - still.angle).toBeCloseTo(0.5, 9)
    expect(turned.radius).toBeCloseTo(still.radius, 9)
  })
})

describe('spiralPoint, notes out of the drawn octaves', () => {
  it('folds a note below the spiral up by octaves', () => {
    expect(spiralPoint(31, shape, 1)).toEqual(spiralPoint(43, shape, 1))
  })

  it('folds a note above the spiral down by octaves', () => {
    expect(spiralPoint(100, shape, 1)).toEqual(spiralPoint(88, shape, 1))
  })
})
