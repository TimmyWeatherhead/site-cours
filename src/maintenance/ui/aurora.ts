/**
 * The aurora of the maintenance page: soft coloured bands that fill the
 * whole screen and undulate slowly behind the spiral, still when the
 * visitor asks for reduced motion (the caller then gives time 0).
 */
import { AURORA } from '../domain/maintenanceRules.ts'
import type { ScenePalette } from './maintenanceScene.ts'

export const AURORA_BANDS = AURORA.bands

const COLOURS: readonly (keyof ScenePalette)[] = ['accent', 'violet', 'cyan', 'green']

/**
 * Height of the crest of a band, as a share of the page height.
 * @param u position across the page, from 0 (left) to 1 (right).
 */
export function auroraCrest(band: number, u: number, time: number): number {
  const phase = band * 1.7
  const swell =
    0.6 * Math.sin(2 * Math.PI * u + time * AURORA.speed + phase) +
    0.4 * Math.sin(4.3 * u - time * AURORA.speed * 1.6 + phase * 2)
  return AURORA.firstCrest + band * AURORA.spacing + AURORA.amplitude * swell
}

export function drawAurora(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  palette: ScenePalette,
): void {
  const points = 48
  context.save()
  for (let band = 0; band < AURORA_BANDS; band++) {
    const colour = palette[COLOURS[band % COLOURS.length] ?? 'accent']
    const top = height * (auroraCrest(band, 0.5, time) - AURORA.thickness / 2)
    const gradient = context.createLinearGradient(0, top, 0, top + height * AURORA.thickness)
    gradient.addColorStop(0, 'transparent')
    gradient.addColorStop(0.5, colour)
    gradient.addColorStop(1, 'transparent')
    context.globalAlpha = AURORA.opacity
    context.fillStyle = gradient
    context.beginPath()
    for (let i = 0; i <= points; i++) {
      const u = i / points
      context.lineTo(u * width, height * (auroraCrest(band, u, time) - AURORA.thickness / 2))
    }
    for (let i = points; i >= 0; i--) {
      const u = i / points
      context.lineTo(u * width, height * (auroraCrest(band, u, time) + AURORA.thickness / 2))
    }
    context.closePath()
    context.fill()
  }
  context.restore()
}
