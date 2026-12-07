/**
 * The animated background of the maintenance page, drawn on a canvas: the
 * themes of the courses (curves, vectors, a normal law, a Taylor series,
 * code, symbols) float over an aurora that fills the screen (aurora.ts),
 * around a golden rosette, and the music is drawn on
 * the pitch spiral (domain/pitchSpiral.ts). Colours come from the site's
 * theme (CSS variables), so the scene follows the dark and the light theme.
 */
import type { HeardNote } from '../application/musicPlayer.ts'
import {
  HIGHEST_MIDI,
  LOWEST_MIDI,
  MOTIF_COUNT,
  PITCH_NAMES,
  TRAIL_SECONDS,
} from '../domain/maintenanceRules.ts'
import { spiralPoint, type SpiralShape } from '../domain/pitchSpiral.ts'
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

type MotifKind = 'wave' | 'parabola' | 'vectors' | 'normal' | 'taylor' | 'code' | 'symbol' | 'uml'
const KINDS: readonly MotifKind[] = [
  'wave',
  'parabola',
  'vectors',
  'normal',
  'taylor',
  'code',
  'symbol',
  'uml',
]
const CODE_LINES: readonly string[] = [
  'def f(x):',
  '    return x**2',
  '$ cd fil-1',
  'for k in range(n):',
  'Σ aₖ xᵏ / k!',
  'git commit -m',
]
const SYMBOLS: readonly string[] = ['∫', 'Σ', 'π', '∂', '√', 'φ', '∞', 'Δ']
const COLOURS: readonly (keyof ScenePalette)[] = [
  'accent',
  'violet',
  'yellow',
  'green',
  'pink',
  'cyan',
  'orange',
]

export interface Motif {
  readonly kind: MotifKind
  /** Position, as a share of the width and the height. */
  readonly x: number
  readonly y: number
  readonly size: number
  readonly phase: number
  readonly colour: keyof ScenePalette
  readonly drift: number
}

/** The same motifs at each visit: a fixed seed for a small random generator. */
export function createMotifs(count = MOTIF_COUNT, seed = 7): Motif[] {
  let state = seed
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  return Array.from({ length: count }, (_, index) => ({
    kind: KINDS[index % KINDS.length] ?? 'wave',
    x: 0.06 + 0.88 * random(),
    y: 0.08 + 0.84 * random(),
    size: 0.7 + 0.6 * random(),
    phase: random() * 2 * Math.PI,
    colour: COLOURS[index % COLOURS.length] ?? 'accent',
    drift: 0.5 + random(),
  }))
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
  readonly motifs: readonly Motif[]
  /** Reduced motion: the motifs stay still. */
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

const SHAPE: SpiralShape = {
  lowestMidi: LOWEST_MIDI,
  highestMidi: HIGHEST_MIDI,
  notesPerOctave: 12,
}

export function drawScene(context: CanvasRenderingContext2D, frame: SceneFrame): void {
  const { width, height } = frame
  context.clearRect(0, 0, width, height)
  drawAurora(context, width, height, frame.still ? 0 : frame.time, frame.palette)
  const place = spiralPlace(width, height)
  const radius = place.radius
  for (const motif of frame.motifs) drawMotif(context, motif, frame, place)
  context.save()
  context.translate(place.x, place.y)
  drawRosette(context, frame, radius)
  drawSpiral(context, frame, radius)
  context.restore()
}

function drawMotif(
  context: CanvasRenderingContext2D,
  motif: Motif,
  frame: SceneFrame,
  place: { x: number; y: number; radius: number },
): void {
  const t = frame.still ? 0 : frame.time
  const scale = (motif.size * Math.min(frame.width, frame.height)) / 520
  const x =
    motif.x * frame.width + (frame.still ? 0 : 14 * Math.sin(t * 0.05 * motif.drift + motif.phase))
  const y =
    motif.y * frame.height + (frame.still ? 0 : 10 * Math.cos(t * 0.04 * motif.drift + motif.phase))
  const colour = frame.palette[motif.colour]
  context.save()
  context.translate(x, y)
  context.scale(scale, scale)
  // A motif inside the spiral fades, so that the music stays readable.
  const inside = Math.hypot(x - place.x, y - place.y) < place.radius * 1.1
  context.globalAlpha = (0.36 + 0.1 * Math.sin(t * 0.6 + motif.phase)) * (inside ? 0.3 : 1)
  context.strokeStyle = colour
  context.fillStyle = colour
  context.lineWidth = 2
  context.lineCap = 'round'
  const curve = (points: number, at: (u: number) => [number, number]) => {
    context.beginPath()
    for (let i = 0; i <= points; i++) context.lineTo(...at(i / points))
    context.stroke()
  }
  switch (motif.kind) {
    case 'wave':
      curve(60, (u) => [u * 90 - 45, -14 * Math.sin(u * 3 * Math.PI + t * 1.5 + motif.phase)])
      break
    case 'parabola':
      curve(40, (u) => [u * 70 - 35, 22 - ((u * 70 - 35) ** 2 / 40) * (1 + 0.2 * Math.sin(t))])
      break
    case 'vectors':
      for (const [offset, name] of [
        [0, motif.colour],
        [1.2, 'yellow'],
      ] as const) {
        const angle = t * 0.4 + motif.phase + offset
        context.strokeStyle = frame.palette[name]
        context.fillStyle = frame.palette[name]
        arrow(context, 34 * Math.cos(angle), 34 * Math.sin(angle))
      }
      break
    case 'normal':
      curve(80, (u) => {
        const v = u * 80 - 40
        return [v, 18 - 30 * Math.exp(-(v * v) / 300)]
      })
      for (let v = -30; v <= 30; v += 6) {
        const h = 27 * Math.exp(-(v * v) / 300)
        context.strokeRect(v - 2.5, 18 - h, 5, h)
      }
      break
    case 'taylor': {
      curve(80, (u) => [u * 80 - 40, -18 * Math.sin((u * 80 - 40) / 12)])
      const terms = 1 + 2 * (Math.floor(t / 2 + motif.phase) % 4)
      context.strokeStyle = frame.palette.yellow
      curve(80, (u) => {
        const v = (u * 80 - 40) / 12
        let sum = 0
        let term = v
        for (let k = 1; k <= terms; k += 2) {
          sum += term
          term *= (-v * v) / ((k + 1) * (k + 2))
        }
        return [u * 80 - 40, Math.max(-30, Math.min(30, -18 * sum))]
      })
      break
    }
    case 'code':
      context.font = '13px "JetBrains Mono Variable", monospace'
      CODE_LINES.slice(0, 3).forEach((line, index) => {
        const shown =
          CODE_LINES[(index + Math.floor(t / 3 + motif.phase)) % CODE_LINES.length] ?? line
        context.fillText(shown, -50, index * 17 - 12)
      })
      break
    case 'symbol':
      context.font = '40px "Inter Variable", sans-serif'
      context.fillText(SYMBOLS[Math.floor(t / 4 + motif.phase) % SYMBOLS.length] ?? 'π', -12, 14)
      break
    case 'uml':
      context.strokeRect(-36, -24, 72, 48)
      context.beginPath()
      context.moveTo(-36, -8)
      context.lineTo(36, -8)
      context.moveTo(-36, 8)
      context.lineTo(36, 8)
      context.stroke()
      context.font = '11px "JetBrains Mono Variable", monospace'
      context.fillText('Cours', -16, -12)
      break
  }
  context.restore()
}

function arrow(context: CanvasRenderingContext2D, x: number, y: number): void {
  const angle = Math.atan2(y, x)
  context.beginPath()
  context.moveTo(0, 0)
  context.lineTo(x, y)
  context.stroke()
  context.beginPath()
  context.moveTo(x, y)
  context.lineTo(x - 8 * Math.cos(angle - 0.4), y - 8 * Math.sin(angle - 0.4))
  context.lineTo(x - 8 * Math.cos(angle + 0.4), y - 8 * Math.sin(angle + 0.4))
  context.fill()
}

/** Twelve golden spirals (r = a·φ^(2θ/π)) turning slowly behind the music. */
function drawRosette(context: CanvasRenderingContext2D, frame: SceneFrame, radius: number): void {
  const growth = Math.log((1 + Math.sqrt(5)) / 2) / (Math.PI / 2)
  context.save()
  context.rotate(frame.still ? 0 : frame.time * 0.05)
  context.lineWidth = 1
  context.globalAlpha = 0.16
  for (let arm = 0; arm < 12; arm++) {
    context.rotate(Math.PI / 6)
    context.strokeStyle = arm % 2 === 0 ? frame.palette.yellow : frame.palette.violet
    context.beginPath()
    for (let i = 0; i <= 90; i++) {
      const theta = (i / 90) * 4.4
      const r = radius * 0.04 * Math.exp(growth * theta)
      if (r > radius * 1.1) break
      context.lineTo(r * Math.cos(theta), r * Math.sin(theta))
    }
    context.stroke()
  }
  context.restore()
}

function drawSpiral(context: CanvasRenderingContext2D, frame: SceneFrame, radius: number): void {
  const { palette } = frame
  context.save()
  context.globalAlpha = 0.35
  context.strokeStyle = palette.muted
  context.lineWidth = 1
  context.beginPath()
  for (let midi = LOWEST_MIDI; midi <= HIGHEST_MIDI; midi += 0.25) {
    const point = spiralPoint(midi, SHAPE, radius)
    // spiralPoint wraps the angle at each C: the guide is drawn without the jump.
    const angle = ((midi - LOWEST_MIDI) / 12) * 2 * Math.PI - Math.PI / 2
    context.lineTo(point.radius * Math.cos(angle), point.radius * Math.sin(angle))
  }
  context.stroke()
  context.globalAlpha = 0.75
  context.fillStyle = palette.muted
  context.font = '12px "JetBrains Mono Variable", monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  PITCH_NAMES.forEach((name, step) => {
    const angle = (step / 12) * 2 * Math.PI - Math.PI / 2
    context.fillText(name, radius * 1.1 * Math.cos(angle), radius * 1.1 * Math.sin(angle))
  })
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
    const a = spiralPoint(from.midi, SHAPE, radius)
    const b = spiralPoint(to.midi, SHAPE, radius)
    context.globalAlpha = strength * 0.85 * (1 - to.age / TRAIL_SECONDS)
    context.beginPath()
    context.moveTo(a.x, a.y)
    context.lineTo(b.x, b.y)
    context.stroke()
  }
  context.fillStyle = palette.yellow
  for (const note of notes) {
    const point = spiralPoint(note.midi, SHAPE, radius)
    context.globalAlpha = strength * Math.max(0.15, 1 - note.age / TRAIL_SECONDS)
    context.beginPath()
    context.arc(point.x, point.y, 3 + 9 * Math.exp(-note.age * 2), 0, 2 * Math.PI)
    context.fill()
  }
  context.restore()
}
