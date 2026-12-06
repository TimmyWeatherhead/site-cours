/**
 * The settings of the margin decoration (config/decor.json, reserved to the
 * admin): checked at each publication by `npm run check:config`, so that a
 * mistake never reaches the site.
 */
import { isObject, unknownKeys, type Fields } from '../../config/domain/settingsFields.ts'

export interface DecorConfig {
  readonly gears: {
    readonly innerRadius: number
    readonly teeth: number
    readonly toothDepth: number
    readonly samplesPerTooth: number
  }
  readonly travel: { readonly start: number; readonly end: number }
  readonly minimumMarginRem: number
}

export interface DecorConfigReading {
  readonly config: DecorConfig
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

const GEAR_KEYS = ['innerRadius', 'teeth', 'toothDepth', 'samplesPerTooth'] as const

export function readDecorConfig(raw: unknown): DecorConfigReading {
  const problems: string[] = []
  const fields: Fields = isObject(raw) ? raw : {}
  if (!isObject(raw)) problems.push('le fichier doit contenir un objet { … }')
  unknownKeys(fields, ['gears', 'travel', 'minimumMarginRem'], '', problems)
  const gearFields: Fields = isObject(fields.gears) ? fields.gears : {}
  unknownKeys(gearFields, GEAR_KEYS, 'gears.', problems)
  const [innerRadius, teeth, toothDepth, samplesPerTooth] = GEAR_KEYS.map((key) =>
    positive(gearFields[key], `gears.${key}`, problems),
  ) as [number, number, number, number]
  if (problems.length === 0 && !isFibonacci(teeth))
    problems.push(
      `« gears.teeth » doit être un nombre de la suite de Fibonacci (5, 8, 13, 21, 34…), pas ${teeth}`,
    )
  const travel = readTravel(fields.travel, problems)
  const minimumMarginRem = positive(fields.minimumMarginRem, 'minimumMarginRem', problems)
  return {
    config: {
      gears: { innerRadius, teeth, toothDepth, samplesPerTooth },
      travel,
      minimumMarginRem,
    },
    problems,
  }
}

function positive(value: unknown, name: string, problems: string[]): number {
  if (typeof value === 'number' && value > 0) return value
  problems.push(`« ${name} » doit être un nombre positif, pas ${String(JSON.stringify(value))}`)
  return 0
}

function readTravel(raw: unknown, problems: string[]): DecorConfig['travel'] {
  const fields: Fields = isObject(raw) ? raw : {}
  unknownKeys(fields, ['start', 'end'], 'travel.', problems)
  const { start, end } = fields
  if (typeof start === 'number' && typeof end === 'number' && 0 < start && start < end && end < 1)
    return { start, end }
  problems.push(
    `« travel » doit vérifier 0 < start < end < 1, pas start ${String(start)} et end ${String(end)}`,
  )
  return { start: 0, end: 1 }
}

function isFibonacci(value: number): boolean {
  let [previous, current] = [1, 1]
  while (current < value) [previous, current] = [current, previous + current]
  return current === value
}
