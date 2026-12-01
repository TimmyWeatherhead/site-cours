import { describe, expect, it } from 'vitest'
import {
  CYCLE_MS,
  faviconShapes,
  morphProgressWith,
  FRAME_STEPS,
  faviconSvg,
  frameFile,
  morphProgress,
  stepAt,
} from '../faviconMorph.ts'

/** Points ending each curve of the outline, read back from the drawing. */
function outlineEnds(svg: string): [number, number][] {
  const outline = /<path class="outline" d="([^"]+)"/.exec(svg)?.[1] ?? ''
  const numbers = outline.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  // M x y, then six curves of three points each: the end is the third point.
  return Array.from({ length: 6 }, (_, curve) => {
    const end = 2 + curve * 6 + 4
    return [numbers[end] ?? NaN, numbers[end + 1] ?? NaN]
  })
}

const distance = ([x, y]: [number, number]) => Math.hypot(x - 32, y - 32)

describe('favicon morph (cube to sphere)', () => {
  it('holds the cube, turns it into a sphere, holds the sphere, then turns back', () => {
    expect(morphProgress(0)).toBe(0)
    expect(morphProgress(CYCLE_MS * 0.3)).toBe(0)
    expect(morphProgress(CYCLE_MS * 0.425)).toBeCloseTo(0.5)
    expect(morphProgress(CYCLE_MS * 0.6)).toBe(1)
    expect(morphProgress(CYCLE_MS * 0.925)).toBeCloseTo(0.5)
    expect(morphProgress(CYCLE_MS)).toBe(0)
    expect(morphProgress(CYCLE_MS * 1.6)).toBe(1)
  })

  it('eases in and out of each change', () => {
    const start = morphProgress(CYCLE_MS * 0.36)
    const middle = morphProgress(CYCLE_MS * 0.43) - morphProgress(CYCLE_MS * 0.42)
    expect(start).toBeLessThan(0.01)
    expect(middle).toBeGreaterThan(start)
  })

  it('draws the cube as a hexagon and the sphere as a circle', () => {
    const cube = outlineEnds(faviconSvg(0))
    const sphere = outlineEnds(faviconSvg(1))
    for (const corner of cube) expect(distance(corner)).toBeCloseTo(21, 1)
    for (const point of sphere) expect(distance(point)).toBeCloseTo(21, 1)
    expect(faviconSvg(0)).not.toBe(faviconSvg(1))
    expect(faviconSvg(0)).toMatch(
      /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 64 64">/,
    )
    expect(faviconSvg(0)).not.toMatch(/<script|<animate/)
    // Measured on the icon, not on each line: a straight vertical edge has no
    // width, and a gradient measured on it would not be painted at all.
    expect(faviconSvg(0)).toMatch(/<linearGradient id="g" gradientUnits="userSpaceOnUse"/)
  })

  it('never draws over the top face of the cube while it turns into a sphere', () => {
    for (let step = 0; step <= 20; step++) {
      const svg = faviconSvg(step / 20)
      const low = /<path class="meridian-low" d="([^"]+)"/.exec(svg)?.[1] ?? ''
      const ys = (low.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []).filter((_, i) => i % 2 === 1)
      for (const y of ys) expect(y, `step ${step}`).toBeGreaterThanOrEqual(32)
    }
    // The top of the meridian only fades in once the cube is nearly round.
    const high = (progress: number) =>
      Number(/class="meridian-high"[^>]*opacity="([\d.]+)"/.exec(faviconSvg(progress))?.[1])
    expect(high(0)).toBe(0)
    expect(high(0.6)).toBe(0)
    expect(high(1)).toBe(1)
  })

  it('names one image per step of the change, from the cube to the sphere', () => {
    expect(frameFile(0)).toBe('favicon/morph-00.svg')
    expect(frameFile(FRAME_STEPS)).toBe(`favicon/morph-${FRAME_STEPS}.svg`)
    expect(stepAt(0)).toBe(0)
    expect(stepAt(CYCLE_MS * 0.6)).toBe(FRAME_STEPS)
  })

  it('can hold each shape longer, as the header logo does (45 s, then a short change)', () => {
    const [hold, change] = [45_000, 600]
    expect(morphProgressWith(44_000, hold, change)).toBe(0)
    expect(morphProgressWith(hold + change / 2, hold, change)).toBeCloseTo(0.5)
    expect(morphProgressWith(hold + change + 30_000, hold, change)).toBe(1)
    expect(morphProgressWith(2 * (hold + change), hold, change)).toBe(0)
  })

  it('gives the shapes on their own, so that a page can draw them inline', () => {
    const shapes = faviconShapes(1)
    expect(faviconSvg(1)).toContain(`d="${shapes.outline}"`)
    expect(faviconSvg(1)).toContain(`d="${shapes.meridianLow}"`)
    expect(shapes.fade).toBe(1)
    expect(faviconShapes(0).fade).toBe(0)
  })
})
