import { describe, expect, it } from 'vitest'
import { readDecorConfig } from '../decorConfig.ts'

const VALID = {
  $comment: 'décor',
  gears: { innerRadius: 40, teeth: 21, toothDepth: 7, samplesPerTooth: 10 },
  travel: { start: 0.14, turns: 1, screensPerTurn: 4 },
  minimumMarginRem: 15,
}

describe('readDecorConfig', () => {
  it('reads the settings of the margin decoration', () => {
    const { $comment: _, ...settings } = VALID
    expect(readDecorConfig(VALID)).toEqual({ config: settings, problems: [] })
  })

  it('asks for a number of teeth taken from the Fibonacci sequence', () => {
    expect(readDecorConfig({ ...VALID, gears: { ...VALID.gears, teeth: 20 } }).problems).toEqual([
      '« gears.teeth » doit être un nombre de la suite de Fibonacci (5, 8, 13, 21, 34…), pas 20',
    ])
  })

  it('refuses sizes that are not positive numbers', () => {
    const gears = { ...VALID.gears, innerRadius: -1, samplesPerTooth: 'dix' }
    expect(readDecorConfig({ ...VALID, gears }).problems).toEqual([
      '« gears.innerRadius » doit être un nombre positif, pas -1',
      '« gears.samplesPerTooth » doit être un nombre positif, pas "dix"',
    ])
  })

  it('asks for a start within the first turn and at least one full turn', () => {
    expect(readDecorConfig({ ...VALID, travel: { ...VALID.travel, start: 1.2 } }).problems).toEqual(
      ['« travel » doit vérifier 0 ≤ start < 1 et turns ≥ 1, pas start 1.2 et turns 1'],
    )
    expect(
      readDecorConfig({ ...VALID, travel: { ...VALID.travel, start: 0, turns: 0.7 } }).problems,
    ).toEqual(['« travel » doit vérifier 0 ≤ start < 1 et turns ≥ 1, pas start 0 et turns 0.7'])
  })

  it('asks for the screens to scroll for one turn', () => {
    const travel = { ...VALID.travel, screensPerTurn: 0 }
    expect(readDecorConfig({ ...VALID, travel }).problems).toEqual([
      '« travel.screensPerTurn » doit être un nombre positif, pas 0',
    ])
  })

  it('names an unknown or missing setting', () => {
    const { minimumMarginRem: _, ...missing } = VALID
    expect(readDecorConfig({ ...missing, colour: 'or' }).problems).toEqual([
      'réglage inconnu « colour » (réglages connus : gears, travel, minimumMarginRem)',
      '« minimumMarginRem » doit être un nombre positif, pas undefined',
    ])
  })
})
