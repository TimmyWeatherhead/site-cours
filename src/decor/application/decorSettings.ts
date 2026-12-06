/**
 * Settings of the margin decoration, read from decor.config.json; the
 * growth of the spiral is the golden ratio squared, so that it is a
 * Fibonacci spiral whatever the file says.
 */
import config from '../decor.config.json'
import type { GearPairSettings } from '../domain/fibonacciGears.ts'
import type { GearTravel } from '../domain/marginDecor.ts'

export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2

export interface DecorSettings {
  readonly gears: GearPairSettings
  readonly travel: GearTravel
  readonly minimumMarginRem: number
}

export const DECOR_SETTINGS: DecorSettings = {
  gears: { ...config.gears, growthPerTurn: GOLDEN_RATIO ** 2 },
  travel: config.travel,
  minimumMarginRem: config.minimumMarginRem,
}
