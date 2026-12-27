import { describe, expect, it } from 'vitest'
import { smallProjectMap } from '../../application/__tests__/smallProjectMap.ts'
import { addressOfChoices, choicesFromAddress } from '../projectAddress.ts'

describe('project address', () => {
  it('reads back the choices it wrote', () => {
    const choices = {
      type: 'scrap',
      size: 'large',
      actor: 'lead',
      decisiveOnly: true,
      traits: ['run', 'scrapping'],
      document: 'disposal-proof',
      gate: 'need',
      phase: 'commissioning',
    } as const
    const address = addressOfChoices(choices)
    expect(address).toEqual({
      type: 'scrap',
      taille: 'grand',
      acteur: 'lead',
      decisifs: 'oui',
      avec: 'run.scrapping',
      jalon: 'need',
      etape: 'commissioning',
      document: 'disposal-proof',
    })
    expect(choicesFromAddress(address, smallProjectMap)).toEqual(choices)
  })

  it('leaves out what it does not know', () => {
    const query = {
      type: 'x',
      taille: 'x',
      acteur: ['lead'],
      decisifs: 'x',
      document: 'x',
      jalon: 'x',
      etape: 'x',
    }
    expect(choicesFromAddress(query, smallProjectMap)).toEqual({})
    expect(choicesFromAddress({ avec: 'x.run' }, smallProjectMap)).toEqual({ traits: ['run'] })
    expect(addressOfChoices({})).toEqual({})
  })
})
