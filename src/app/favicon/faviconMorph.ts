/**
 * The tab icon (B, « fil de fer »): a cube drawn with lines that turns into a
 * sphere and back. Both drawings share the same curves, so every step in
 * between is a blend of their points. The images are files of the site
 * (public/favicon/), written by `npm run favicon` from this drawing.
 */

/** One loop of the tab icon: cube, change, sphere, change back (milliseconds). */
export const CYCLE_MS = 4000
/** Images between the cube (0) and the sphere (FRAME_STEPS). */
export const FRAME_STEPS = 12

const CENTRE = 32
const RADIUS = 21
const ACCENT = '#7cb7ff'
const VIOLET = '#c792ea'
const TILE = '#14161a'

type Point = readonly [number, number]

/** Tab icon: each shape is held 1.4 s, each change takes 0.6 s (a 4 s loop). */
const TAB_HOLD_MS = 1400
const TAB_CHANGE_MS = 600

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * 0 for the cube, 1 for the sphere, at a moment of a loop that holds each
 * shape `holdMs` and spends `changeMs` changing from one to the other.
 */
export function morphProgressWith(timeMs: number, holdMs: number, changeMs: number): number {
  const loop = 2 * (holdMs + changeMs)
  const moment = ((timeMs % loop) + loop) % loop
  const half = holdMs + changeMs
  const within = moment % half
  const changed = within <= holdMs ? 0 : easeInOut((within - holdMs) / changeMs)
  return moment < half ? changed : 1 - changed
}

/** Progress of the tab icon (its 4 s loop). */
export const morphProgress = (timeMs: number) =>
  morphProgressWith(timeMs, TAB_HOLD_MS, TAB_CHANGE_MS)

export const stepAt = (timeMs: number) => Math.round(morphProgress(timeMs) * FRAME_STEPS)

export const frameFile = (step: number) => `favicon/morph-${String(step).padStart(2, '0')}.svg`

const at = (degrees: number, radius = RADIUS): Point => [
  CENTRE + radius * Math.cos((degrees * Math.PI) / 180),
  CENTRE + radius * Math.sin((degrees * Math.PI) / 180),
]
const third = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
]
/** A straight line written as a curve, so that it can blend with a curve. */
const line = (from: Point, to: Point): Point[] => [
  third(from, to, 1 / 3),
  third(from, to, 2 / 3),
  to,
]

const CORNERS = [-90, -30, 30, 90, 150, 210]
const centre: Point = [CENTRE, CENTRE]

/** Outline: the hexagon of the cube, or the circle of the sphere (6 curves). */
function hexagon(): Point[] {
  return [
    at(-90),
    ...CORNERS.flatMap((corner, index) =>
      line(at(corner), at(CORNERS[(index + 1) % CORNERS.length] ?? -90)),
    ),
  ]
}
function circle(): Point[] {
  const handle = (4 / 3) * Math.tan(Math.PI / 12) * RADIUS
  const tangent = (degrees: number, sign: number): Point => {
    const radians = (degrees * Math.PI) / 180
    return [sign * -Math.sin(radians) * handle, sign * Math.cos(radians) * handle]
  }
  return [
    at(-90),
    ...CORNERS.flatMap((corner) => {
      const [from, to] = [at(corner), at(corner + 60)]
      const [out, back] = [tangent(corner, 1), tangent(corner + 60, -1)]
      return [
        [from[0] + out[0], from[1] + out[1]] as Point,
        [to[0] + back[0], to[1] + back[1]] as Point,
        to,
      ]
    }),
  ]
}

/** Edges meeting at the front corner of the top face, or the front of the equator. */
const KAPPA = 0.5523
const EQUATOR_DEPTH = 8
function topEdges(): Point[] {
  return [at(210), ...line(at(210), centre), ...line(centre, at(-30))]
}
function equator(): Point[] {
  const left: Point = [CENTRE - RADIUS, CENTRE]
  const right: Point = [CENTRE + RADIUS, CENTRE]
  const front: Point = [CENTRE, CENTRE + EQUATOR_DEPTH]
  return [
    left,
    [left[0], CENTRE + KAPPA * EQUATOR_DEPTH],
    [CENTRE - KAPPA * RADIUS, front[1]],
    front,
    [CENTRE + KAPPA * RADIUS, front[1]],
    [right[0], CENTRE + KAPPA * EQUATOR_DEPTH],
    right,
  ]
}

/** Front vertical edge of the cube, or the lower half of the meridian. */
const MERIDIAN_WIDTH = 11
function frontEdge(): Point[] {
  return [centre, ...line(centre, at(90))]
}
function lowerMeridian(): Point[] {
  return [
    [CENTRE + MERIDIAN_WIDTH, CENTRE],
    [CENTRE + MERIDIAN_WIDTH, CENTRE + KAPPA * RADIUS],
    [CENTRE + KAPPA * MERIDIAN_WIDTH, CENTRE + RADIUS],
    at(90),
  ]
}
/** Upper half of the meridian: only on the sphere, it would cross the top face. */
function upperMeridian(): Point[] {
  return [
    at(-90),
    [CENTRE + KAPPA * MERIDIAN_WIDTH, CENTRE - RADIUS],
    [CENTRE + MERIDIAN_WIDTH, CENTRE - KAPPA * RADIUS],
    [CENTRE + MERIDIAN_WIDTH, CENTRE],
  ]
}

const blend = (from: Point[], to: Point[], progress: number): Point[] =>
  from.map((point, index) => third(point, to[index] ?? point, progress))

const number = (value: number) => String(Math.round(value * 100) / 100)
const point = ([x, y]: Point) => `${number(x)} ${number(y)}`

/** A path: M, then curves of three points each. */
function path([start, ...rest]: Point[], close = false): string {
  let d = `M${point(start ?? centre)}`
  for (let curve = 0; curve < rest.length; curve += 3)
    d += ` C${rest
      .slice(curve, curve + 3)
      .map(point)
      .join(' ')}`
  return close ? `${d} Z` : d
}

/** The four lines of the icon at a progress of the change (0 cube, 1 sphere). */
export interface FaviconShapes {
  readonly outline: string
  readonly equator: string
  readonly meridianLow: string
  readonly meridianHigh: string
  /** Opacity of the top of the meridian, which only shows on a nearly round shape. */
  readonly fade: number
}

export function faviconShapes(progress: number): FaviconShapes {
  return {
    outline: path(blend(hexagon(), circle(), progress), true),
    equator: path(blend(topEdges(), equator(), progress)),
    meridianLow: path(blend(frontEdge(), lowerMeridian(), progress)),
    meridianHigh: path(upperMeridian()),
    fade: Number(number(Math.min(1, Math.max(0, (progress - 0.6) / 0.4)))),
  }
}

export const LOGO_ACCENT = ACCENT
export const LOGO_VIOLET = VIOLET

/** The icon at a progress of the change: 0 is the cube, 1 the sphere. */
export function faviconSvg(progress: number): string {
  const shapes = faviconShapes(progress)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="54" y2="54"><stop offset="0" stop-color="${ACCENT}"/><stop offset="1" stop-color="${VIOLET}"/></linearGradient></defs>` +
    `<rect width="64" height="64" rx="14" fill="${TILE}"/>` +
    '<g fill="none" stroke="url(#g)" stroke-linecap="round" stroke-linejoin="round">' +
    `<path class="outline" d="${shapes.outline}" stroke-width="4"/>` +
    `<path class="equator" d="${shapes.equator}" stroke-width="3"/>` +
    `<path class="meridian-low" d="${shapes.meridianLow}" stroke-width="3"/>` +
    `<path class="meridian-high" d="${shapes.meridianHigh}" stroke-width="3" opacity="${shapes.fade}"/>` +
    '</g></svg>\n'
  )
}
