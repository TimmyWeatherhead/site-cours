import { describe, expect, it } from 'vitest'
import { findByReference } from '../courseReference.ts'

const courses = [
  { reference: 'Timmy-RDM-BAS-HMOD-001' },
  { reference: 'Timmy-RDM-BAS-TCOH-001' },
  { reference: 'Timmy-IND-ABE-BBET-001' },
  { reference: null },
  {},
]
const found = (asked: string) => findByReference(courses, asked).map((course) => course.reference)

describe('findByReference', () => {
  it('finds one course by its whole reference, without minding case or spaces around', () => {
    expect(found('Timmy-RDM-BAS-HMOD-001')).toEqual(['Timmy-RDM-BAS-HMOD-001'])
    expect(found(' timmy-rdm-bas-hmod-001 ')).toEqual(['Timmy-RDM-BAS-HMOD-001'])
  })

  it('finds the courses that share the parts asked, joined by dashes or spaces', () => {
    const both = ['Timmy-RDM-BAS-HMOD-001', 'Timmy-RDM-BAS-TCOH-001']
    expect(found('RDM-BAS')).toEqual(both)
    expect(found('rdm bas')).toEqual(both)
  })

  it('accepts an unfinished last part, so that typing narrows the list', () => {
    expect(found('rdm-bas-hm')).toEqual(['Timmy-RDM-BAS-HMOD-001'])
  })

  it('takes a single part only when one course alone has it', () => {
    expect(found('hmod')).toEqual(['Timmy-RDM-BAS-HMOD-001'])
    expect(found('rdm')).toEqual([])
    expect(found('hmo')).toEqual([])
  })

  it('finds nothing when the parts do not follow one another, or nothing is asked', () => {
    expect(found('rdm-hmod')).toEqual([])
    expect(found('  ')).toEqual([])
  })
})
