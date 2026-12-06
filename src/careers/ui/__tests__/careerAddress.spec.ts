import { describe, expect, it } from 'vitest'
import type { CareerGuideDocument } from '../../application/careerGuide.ts'
import { addressOfSelection, selectionFromAddress } from '../careerAddress.ts'

const choice = (id: string) => ({ id, name: id, courses: [], upcoming: [] })
const guide: CareerGuideDocument = {
  schemaVersion: 1,
  grades: [],
  subjects: [],
  sectors: [choice('aero'), choice('auto')],
  families: [
    {
      name: 'Industrie',
      functions: [
        { ...choice('meth'), family: 'Industrie' },
        { ...choice('qual'), family: 'Industrie' },
      ],
    },
  ],
  posts: [choice('comp'), choice('tech')],
  courses: {},
}

describe('selectionFromAddress', () => {
  it('reads the choices of the address', () => {
    expect(
      selectionFromAddress({ secteur: 'auto', fonction: 'qual', poste: 'tech' }, guide),
    ).toEqual({
      sector: 'auto',
      function: 'qual',
      post: 'tech',
    })
  })

  it('takes the first function and post, and no sector, for a missing or unknown choice', () => {
    expect(selectionFromAddress({ fonction: 'nope', secteur: ['x'] }, guide)).toEqual({
      function: 'meth',
      post: 'comp',
    })
  })
})

describe('addressOfSelection', () => {
  it('writes the choices in the address, without an empty sector', () => {
    expect(addressOfSelection({ function: 'meth', post: 'tech' })).toEqual({
      fonction: 'meth',
      poste: 'tech',
    })
    expect(addressOfSelection({ sector: 'aero', function: 'meth', post: 'tech' })).toEqual({
      secteur: 'aero',
      fonction: 'meth',
      poste: 'tech',
    })
  })
})
