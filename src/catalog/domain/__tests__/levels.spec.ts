import { describe, expect, it } from 'vitest'
import { createLevelScale, resolveLevel, type LevelScale } from '../levels.ts'

const names = (scale: LevelScale) => scale.levels.map((level) => level.name)
const scaleOf = (...declared: string[]) => createLevelScale(declared).scale

describe('createLevelScale', () => {
  it('keeps the declared order and gives each level an id and a rank', () => {
    const { scale, warnings } = createLevelScale(['Débutant', 'Intermédiaire', 'Avancé', 'Expert'])
    expect(scale.levels).toEqual([
      { id: 'debutant', name: 'Débutant', rank: 0 },
      { id: 'intermediaire', name: 'Intermédiaire', rank: 1 },
      { id: 'avance', name: 'Avancé', rank: 2 },
      { id: 'expert', name: 'Expert', rank: 3 },
    ])
    expect(warnings).toEqual([])
  })

  it('returns an empty scale without warning when no levels are declared', () => {
    expect(createLevelScale(undefined)).toEqual({ scale: { levels: [] }, warnings: [] })
  })

  it('accepts a single level written as text', () => {
    expect(names(createLevelScale('Débutant').scale)).toEqual(['Débutant'])
  })

  it('ignores a number with a warning', () => {
    const result = createLevelScale(3)
    expect(result.scale.levels).toEqual([])
    expect(result.warnings).toEqual([{ code: 'invalid-levels', detail: '3' }])
  })

  it('refuses a level name that is not a single word, since a dash separates a range', () => {
    const result = createLevelScale(['Débutant', 'Semi-expert', 'Très avancé', 'Expert'])
    expect(names(result.scale)).toEqual(['Débutant', 'Expert'])
    expect(result.warnings).toEqual([
      { code: 'level-name-not-one-word', detail: 'Semi-expert' },
      { code: 'level-name-not-one-word', detail: 'Très avancé' },
    ])
  })

  it('refuses a level that repeats another one once accents and case are ignored', () => {
    const result = createLevelScale(['Avancé', 'avance'])
    expect(names(result.scale)).toEqual(['Avancé'])
    expect(result.warnings).toEqual([{ code: 'duplicate-level', detail: 'avance' }])
  })
})

describe('resolveLevel', () => {
  const scale = scaleOf('Débutant', 'Intermédiaire', 'Avancé', 'Expert')

  it('finds a single level written in short form', () => {
    const result = resolveLevel('avance', scale)
    expect(result.range?.from.name).toBe('Avancé')
    expect(result.range?.to.name).toBe('Avancé')
    expect(result.scale).toBe(scale)
    expect(result.warnings).toEqual([])
  })

  it('finds a level written with accents and capitals', () => {
    expect(resolveLevel('Intermédiaire', scale).range?.from.id).toBe('intermediaire')
  })

  it('reads a range', () => {
    const { range } = resolveLevel('debutant-avance', scale)
    expect([range?.from.name, range?.to.name]).toEqual(['Débutant', 'Avancé'])
  })

  it('puts a reversed range back in order with a warning', () => {
    const result = resolveLevel('expert-debutant', scale)
    expect([result.range?.from.id, result.range?.to.id]).toEqual(['debutant', 'expert'])
    expect(result.warnings).toEqual([{ code: 'reversed-level-range', detail: 'expert-debutant' }])
  })

  it('adds an unknown level at the end of the scale, never as an error', () => {
    const result = resolveLevel('debutant-maitre', scale)
    expect(names(result.scale)).toEqual(['Débutant', 'Intermédiaire', 'Avancé', 'Expert', 'maitre'])
    expect(result.range?.to).toEqual({ id: 'maitre', name: 'maitre', rank: 4 })
    expect(result.warnings).toEqual([{ code: 'unknown-level', detail: 'maitre' }])
    expect(names(scale)).toHaveLength(4)
  })

  it('returns no level without warning when the field is absent', () => {
    expect(resolveLevel(undefined, scale)).toEqual({ range: undefined, scale, warnings: [] })
  })

  it('ignores a value it cannot read, with a warning', () => {
    for (const value of [3, ['debutant'], 'a-b-c', '-expert', '!?']) {
      const result = resolveLevel(value, scale)
      expect(result.range).toBeUndefined()
      expect(result.scale).toBe(scale)
      expect(result.warnings).toEqual([{ code: 'invalid-level', detail: String(value) }])
    }
  })
})
