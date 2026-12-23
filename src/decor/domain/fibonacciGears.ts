/**
 * Two "Fibonacci gears": non-circular gears whose pitch curve is a piece of
 * logarithmic spiral, the curve that the squares of the Fibonacci sequence
 * draw. Two identical spirals turning about their poles stay in contact on
 * the line of the axles and roll without slipping (the angle between the
 * spiral and its radius is the same everywhere): the first gear, small side
 * first, drives the second, large side first, and the speed ratio changes
 * all along the turn.
 *
 * The pitch curve covers one turn, from the inner radius to the outer one;
 * a straight edge closes it. When the contact reaches that edge, the large
 * side of one gear gives way to its small side while the other does the
 * opposite: the sum of the radii stays the same, so the gears turn round and
 * round. The progress counts the turns and chooses the point of contact.
 */

export interface GearPairSettings {
  /** Smallest radius of the pitch curve. */
  readonly innerRadius: number
  /** Outer radius ÷ inner radius after one turn (φ² for a Fibonacci spiral). */
  readonly growthPerTurn: number
  /** Number of teeth along the pitch curve. */
  readonly teeth: number
  /** Height of a tooth on each side of the pitch curve. */
  readonly toothDepth: number
  /** Points of the outline for each tooth. */
  readonly samplesPerTooth: number
}

export interface GearPair {
  readonly settings: GearPairSettings
  /** Growth rate of the spiral: r(θ) = innerRadius · e^(rate · θ). */
  readonly rate: number
  readonly outerRadius: number
  readonly axleDistance: number
  /** Length of the pitch curve. */
  readonly pitchLength: number
}

/** Position of the two gears for a progress: angles in radians, counter-clockwise. */
export interface Mesh {
  readonly drivingTurn: number
  readonly drivenTurn: number
  readonly drivingRadius: number
  readonly drivenRadius: number
}

export type GearRole = 'driving' | 'driven'

const FULL_TURN = 2 * Math.PI
/** Above this share of a tooth, the flanks of the teeth are flat (trapezoidal teeth). */
const TOOTH_SQUARENESS = 1.6
/** Teeth that flatten towards the straight edge, so that both edges pass without crossing. */
const EASED_TEETH = 2
const DECIMALS = 2

export function createGearPair(settings: GearPairSettings): GearPair {
  const { innerRadius, growthPerTurn, teeth, toothDepth, samplesPerTooth } = settings
  if (!(growthPerTurn > 1)) throw new RangeError('growthPerTurn must be above 1')
  if (!Number.isInteger(teeth) || teeth < 1) throw new RangeError('teeth must be a whole number')
  if (!(toothDepth > 0 && toothDepth < innerRadius)) {
    throw new RangeError('toothDepth must be between 0 and innerRadius')
  }
  if (!Number.isInteger(samplesPerTooth) || samplesPerTooth < 2) {
    throw new RangeError('samplesPerTooth must be a whole number from 2')
  }
  const rate = Math.log(growthPerTurn) / FULL_TURN
  const outerRadius = innerRadius * growthPerTurn
  return {
    settings,
    rate,
    outerRadius,
    axleDistance: innerRadius + outerRadius,
    pitchLength: arcFactor(rate) * (outerRadius - innerRadius),
  }
}

/** Radius of the pitch curve at the angle θ of the gear (0 ≤ θ ≤ one turn). */
export function pitchRadius(pair: GearPair, angle: number): number {
  return pair.settings.innerRadius * Math.exp(pair.rate * angle)
}

/** Mesh after `progress` turns: 1.25 is a quarter of the way through the second turn. */
export function meshAt(pair: GearPair, progress: number): Mesh {
  const turnsDone = Math.floor(progress)
  const contact = (progress - turnsDone) * FULL_TURN
  const drivingRadius = pitchRadius(pair, contact)
  const drivenRadius = pair.axleDistance - drivingRadius
  const drivenContact = Math.log(drivenRadius / pair.settings.innerRadius) / pair.rate
  return {
    drivingTurn: -progress * FULL_TURN,
    drivenTurn: turnsDone * FULL_TURN - drivenContact,
    drivingRadius,
    drivenRadius,
  }
}

/**
 * Outline of one gear around its axle, as an SVG path. The teeth of the
 * driven gear are offset by half a tooth: where the curves touch, a tooth
 * of one gear sits in a gap of the other.
 */
export function gearOutline(pair: GearPair, role: GearRole): string {
  const { teeth, samplesPerTooth, toothDepth, innerRadius } = pair.settings
  const toothLength = pair.pitchLength / teeth
  const phase = role === 'driving' ? 0 : 1 / 2
  const samples = teeth * samplesPerTooth
  const points: string[] = []
  for (let sample = 0; sample <= samples; sample += 1) {
    const length = (sample / samples) * pair.pitchLength
    const radius = innerRadius + length / arcFactor(pair.rate)
    const angle = Math.log(radius / innerRadius) / pair.rate
    const tooth = length / toothLength
    const height = toothDepth * edgeEasing(tooth, teeth) * toothWave(tooth + phase)
    const [x, y] = offsetFromSpiral(pair.rate, radius, angle, height)
    points.push(`${sample === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`)
  }
  return `${points.join(' ')} Z`
}

/** Length of the spiral per unit of radius gained. */
function arcFactor(rate: number): number {
  return Math.sqrt(1 + rate * rate) / rate
}

/** Between -1 and 1, flat at both ends, opposite after half a period. */
function toothWave(position: number): number {
  return Math.max(-1, Math.min(1, TOOTH_SQUARENESS * Math.cos(FULL_TURN * position)))
}

/** From 0 at both ends of the pitch curve to 1 after a few teeth. */
function edgeEasing(tooth: number, teeth: number): number {
  return Math.min(1, tooth / EASED_TEETH, (teeth - tooth) / EASED_TEETH)
}

/** Point of the spiral moved by `height` along its outward normal. */
function offsetFromSpiral(
  rate: number,
  radius: number,
  angle: number,
  height: number,
): [number, number] {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const tangentX = rate * cos - sin
  const tangentY = rate * sin + cos
  const norm = Math.hypot(tangentX, tangentY)
  const normalX = tangentY / norm
  const normalY = -tangentX / norm
  return [radius * cos + height * normalX, radius * sin + height * normalY]
}

function round(value: number): number {
  return Number(value.toFixed(DECIMALS))
}
