import { describe, expect, it } from 'vitest'
import { spiralPoint, type SpiralShape } from '../pitchSpiral.ts'

const shape: SpiralShape = { lowestMidi: 48, highestMidi: 84, notesPerOctave: 12 }

describe('spiralPoint', () => {
  it('puts every C at the top, whatever its octave', () => {
    for (const midi of [48, 60, 72, 84]) {
      const point = spiralPoint(midi, shape, 1)
      expect(point.x).toBeCloseTo(0, 9)
      expect(point.y).toBeLessThan(0)
    }
  })

  it('turns a twelfth of a circle, 30°, at each semitone, clockwise', () => {
    const c = spiralPoint(60, shape, 1)
    const g = spiralPoint(67, shape, 1)
    expect(c.angle).toBeCloseTo(-Math.PI / 2, 9)
    expect(g.angle - c.angle).toBeCloseTo((7 * Math.PI) / 6, 9)
  })

  it('doubles the distance to the centre at each octave, like the frequency', () => {
    expect(spiralPoint(72, shape, 1).radius / spiralPoint(60, shape, 1).radius).toBeCloseTo(2, 9)
  })

  it('reaches the given radius with the highest note', () => {
    expect(spiralPoint(84, shape, 300).radius).toBeCloseTo(300, 9)
  })
})

describe('spiralPoint, notes out of the drawn octaves', () => {
  it('folds a note below the spiral up by octaves, onto the same name', () => {
    expect(spiralPoint(36, shape, 1)).toEqual(spiralPoint(48, shape, 1))
    expect(spiralPoint(31, shape, 1)).toEqual(spiralPoint(55, shape, 1))
  })

  it('folds a note above the spiral down by octaves', () => {
    expect(spiralPoint(86, shape, 1)).toEqual(spiralPoint(74, shape, 1))
    expect(spiralPoint(96, shape, 1)).toEqual(spiralPoint(84, shape, 1))
  })
})
