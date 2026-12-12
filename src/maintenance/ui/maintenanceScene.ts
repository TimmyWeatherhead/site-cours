/**
 * The animated background of the maintenance page, drawn on a canvas: an
 * aurora that fills the screen (aurora.ts) and the golden spiral, the snail
 * of Fibonacci, turning slowly, on which the notes of the music appear
 * (domain/pitchSpiral.ts). Colours come from the site's theme (CSS
 * variables), so the scene follows the dark and the light theme.
 */
import type { HeardNote } from '../application/musicPlayer.ts'
import { OCTAVE_LABELS, SPIRAL, TRAIL_SECONDS } from '../domain/maintenanceRules.ts'
import { spiralAt, spiralPoint } from '../domain/pitchSpiral.ts'
import { drawAurora } from './aurora.ts'

export interface ScenePalette {
  readonly text: string
  readonly muted: string
  readonly accent: string
  readonly violet: string
  readonly yellow: string
  readonly green: string
  readonly pink: string
  readonly cyan: string
  readonly orange: string
}

const PALETTE_VARIABLES: Record<keyof ScenePalette, string> = {
  text: '--color-text',
  muted: '--color-muted',
  accent: '--color-accent',
  violet: '--color-violet',
  yellow: '--color-yellow',
  green: '--color-green',
  pink: '--color-pink',
  cyan: '--color-cyan',
  orange: '--color-orange',
}

export function readPalette(root: HTMLElement): ScenePalette {
  const style = getComputedStyle(root)
  const entries = Object.entries(PALETTE_VARIABLES).map(([name, variable]) => [
    name,
    style.getPropertyValue(variable).trim(),
  ])
  return Object.fromEntries(entries) as ScenePalette
}

export interface SceneFrame {
  readonly width: number
  readonly height: number
  /** Seconds since the page opened. */
  readonly time: number
  readonly heard: readonly HeardNote[]
  /** true while the music plays: the notes are drawn brighter. */
  readonly playing: boolean
  readonly palette: ScenePalette
  /** Reduced motion: the spiral and the aurora stay still. */
  readonly still: boolean
}

/** Below this width (px), the spiral sits above the text; beside it otherwise. */
export const NARROW_SCENE = 640

/** Where the spiral is drawn: beside the text on a wide screen, above it on a narrow one. */
export function spiralPlace(
  width: number,
  height: number,
): { x: number; y: number; radius: number } {
  if (width < NARROW_SCENE)
    return { x: width / 2, y: height * 0.27, radius: Math.min(width * 0.38, height * 0.2) }
  return { x: width * 0.68, y: height / 2, radius: Math.min(width * 0.25, height * 0.4) }
}

/** Angle by which the spiral has turned after `time` seconds. */
export function spiralTurn(time: number, still: boolean): number {
  return still ? 0 : (time / SPIRAL.turnSeconds) * 2 * Math.PI
}

export function drawScene(context: CanvasRenderingContext2D, frame: SceneFrame): void {
  const { width, height } = frame
  context.clearRect(0, 0, width, height)
  drawAurora(context, width, height, frame.still ? 0 : frame.time, frame.palette)
  const place = spiralPlace(width, height)
  context.save()
  context.translate(place.x, place.y)
  drawSpiral(context, frame, place.radius, spiralTurn(frame.time, frame.still))
  context.restore()
}

function drawSpiral(
  context: CanvasRenderingContext2D,
  frame: SceneFrame,
  radius: number,
  turn: number,
): void {
  const { palette } = frame
  context.save()
  context.globalAlpha = 0.45
  context.strokeStyle = palette.yellow
  context.lineWidth = 1.5
  context.beginPath()
  for (let quarters = -SPIRAL.innerQuarters; quarters <= SPIRAL.quarterTurns; quarters += 0.05) {
    const point = spiralAt(quarters, SPIRAL, radius, turn)
    context.lineTo(point.x, point.y)
  }
  context.stroke()
  context.globalAlpha = 0.8
  context.fillStyle = palette.muted
  context.font = '12px "JetBrains Mono Variable", monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  for (const label of OCTAVE_LABELS) {
    const point = spiralPoint(label.midi, SPIRAL, radius, turn)
    const away = 14 + point.radius * 0.06
    context.fillText(
      label.name,
      point.x + away * Math.cos(point.angle),
      point.y + away * Math.sin(point.angle),
    )
  }
  context.restore()

  const strength = frame.playing ? 1 : 0.45
  const notes = [...frame.heard].sort((a, b) => b.age - a.age)
  context.save()
  context.lineWidth = 2
  context.strokeStyle = palette.accent
  for (let i = 1; i < notes.length; i++) {
    const from = notes[i - 1]
    const to = notes[i]
    if (from === undefined || to === undefined) continue
    const a = spiralPoint(from.midi, SPIRAL, radius, turn)
    const b = spiralPoint(to.midi, SPIRAL, radius, turn)
    context.globalAlpha = strength * 0.85 * (1 - to.age / TRAIL_SECONDS)
    context.beginPath()
    context.moveTo(a.x, a.y)
    context.lineTo(b.x, b.y)
    context.stroke()
  }
  context.fillStyle = palette.yellow
  for (const note of notes) {
    const point = spiralPoint(note.midi, SPIRAL, radius, turn)
    context.globalAlpha = strength * Math.max(0.15, 1 - note.age / TRAIL_SECONDS)
    context.beginPath()
    context.arc(point.x, point.y, 3 + 9 * Math.exp(-note.age * 2), 0, 2 * Math.PI)
    context.fill()
  }
  context.restore()
}
