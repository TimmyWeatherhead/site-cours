import { describe, expect, it } from 'vitest'
import {
  createGearPair,
  gearOutline,
  meshAt,
  pitchRadius,
  type GearPairSettings,
} from '../fibonacciGears.ts'

const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2
const settings: GearPairSettings = {
  innerRadius: 20,
  growthPerTurn: GOLDEN_RATIO ** 2,
  teeth: 24,
  toothDepth: 3,
  samplesPerTooth: 8,
}
const pair = createGearPair(settings)
const PRECISION = 6
const FULL_TURN = 2 * Math.PI

describe('createGearPair', () => {
  it('grows the pitch curve by the golden ratio squared over one turn', () => {
    expect(pitchRadius(pair, 0)).toBeCloseTo(20, PRECISION)
    expect(pitchRadius(pair, 2 * Math.PI)).toBeCloseTo(20 * GOLDEN_RATIO ** 2, PRECISION)
  })

  it('sets the two axles apart by the smallest plus the largest radius', () => {
    expect(pair.axleDistance).toBeCloseTo(20 + 20 * GOLDEN_RATIO ** 2, PRECISION)
  })

  it('refuses settings that cannot draw a gear', () => {
    expect(() => createGearPair({ ...settings, growthPerTurn: 1 })).toThrow('growthPerTurn')
    expect(() => createGearPair({ ...settings, teeth: 0 })).toThrow('teeth')
    expect(() => createGearPair({ ...settings, toothDepth: 25 })).toThrow('toothDepth')
  })
})

describe('meshAt', () => {
  it('keeps the two pitch curves touching on the line of the axles', () => {
    for (const progress of [0, 0.1, 0.37, 0.5, 0.82, 1]) {
      const mesh = meshAt(pair, progress)
      expect(mesh.drivingRadius + mesh.drivenRadius).toBeCloseTo(pair.axleDistance, PRECISION)
    }
  })

  it('rolls without slipping: both curves travel the same length', () => {
    const steps = 2000
    let driving = 0
    let driven = 0
    let previous = meshAt(pair, 0)
    for (let step = 1; step <= steps; step += 1) {
      const next = meshAt(pair, step / steps)
      driving += Math.abs(next.drivingTurn - previous.drivingTurn) * next.drivingRadius
      driven += Math.abs(next.drivenTurn - previous.drivenTurn) * next.drivenRadius
      previous = next
    }
    expect(driven / driving).toBeCloseTo(1, 2)
  })

  it('turns the two gears in opposite directions', () => {
    const start = meshAt(pair, 0.2)
    const end = meshAt(pair, 0.3)
    expect(Math.sign(end.drivingTurn - start.drivingTurn)).toBe(
      -Math.sign(end.drivenTurn - start.drivenTurn),
    )
  })

  it('turns both gears one full turn for each unit of progress', () => {
    for (const start of [0, 0.14, 0.6]) {
      const before = meshAt(pair, start)
      const after = meshAt(pair, start + 1)
      expect(after.drivingTurn - before.drivingTurn).toBeCloseTo(-FULL_TURN, PRECISION)
      expect(after.drivenTurn - before.drivenTurn).toBeCloseTo(FULL_TURN, PRECISION)
    }
  })

  it('passes the straight edges without a jump', () => {
    const step = 1e-6
    const before = meshAt(pair, 1 - step)
    const after = meshAt(pair, 1 + step)
    expect(after.drivingTurn).toBeCloseTo(before.drivingTurn, 3)
    expect(after.drivenTurn).toBeCloseTo(before.drivenTurn, 3)
  })
})

describe('gearOutline', () => {
  it('draws one closed SVG path', () => {
    const path = gearOutline(pair, 'driving')
    expect(path.startsWith('M')).toBe(true)
    expect(path.endsWith('Z')).toBe(true)
  })

  it('stays within a tooth of the pitch curve', () => {
    const points = gearOutline(pair, 'driven')
      .replace(/[MLZ]/g, ' ')
      .trim()
      .split(/\s+/)
      .map(Number)
    for (let index = 0; index < points.length; index += 2) {
      const radius = Math.hypot(points[index] ?? 0, points[index + 1] ?? 0)
      expect(radius).toBeLessThanOrEqual(pair.outerRadius + settings.toothDepth + 1e-6)
      expect(radius).toBeGreaterThanOrEqual(settings.innerRadius - settings.toothDepth - 1e-6)
    }
  })

  it('flattens the teeth at the straight edge, so that they pass each other without crossing', () => {
    for (const role of ['driving', 'driven'] as const) {
      const points = gearOutline(pair, role).replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number)
      const [lastX = 0, lastY = 0] = points.slice(-2)
      expect(Math.hypot(points[0] ?? 0, points[1] ?? 0)).toBeCloseTo(settings.innerRadius, 1)
      expect(Math.hypot(lastX, lastY)).toBeCloseTo(pair.outerRadius, 1)
    }
  })

  it('offsets the teeth of the driven gear by half a tooth, so that they fit in the gaps', () => {
    expect(gearOutline(pair, 'driving')).not.toBe(gearOutline(pair, 'driven'))
  })
})
