import { describe, expect, it } from 'vitest'
import { chooseLevelVariant, isZoneMarker } from '../levelText.ts'

describe('chooseLevelVariant', () => {
  it('shows the variant written for the reader year when there is one', () => {
    expect(chooseLevelVariant([0, 2, 4], 2)).toBe(1)
  })

  it('shows the latest variant written for a year up to the reader one', () => {
    expect(chooseLevelVariant([0, 2, 4], 3)).toBe(1)
    expect(chooseLevelVariant([0, 2, 4], 6)).toBe(2)
  })

  it('shows the easiest variant to a reader younger than every variant', () => {
    expect(chooseLevelVariant([2, 4], 0)).toBe(0)
    expect(chooseLevelVariant([4, 2], 0)).toBe(1)
  })

  it('never shows a variant written for an unknown year while another fits', () => {
    expect(chooseLevelVariant([undefined, 1], 5)).toBe(1)
    expect(chooseLevelVariant([undefined, 3], 1)).toBe(1)
  })

  it('shows the first variant when no year is known', () => {
    expect(chooseLevelVariant([undefined, undefined], 2)).toBe(0)
    expect(chooseLevelVariant([1, 3], undefined)).toBe(0)
  })
})

describe('isZoneMarker', () => {
  it('recognises the hidden marker that names a zone for the writers', () => {
    expect(isZoneMarker('<!-- zone-niveau definition-trinome : 3ème → Première -->')).toBe(true)
    expect(isZoneMarker('  <!-- zone-niveau pente : Seconde → Terminale -->  ')).toBe(true)
  })

  it('leaves alone any other line, even a comment', () => {
    expect(isZoneMarker('<!-- note -->')).toBe(false)
    expect(isZoneMarker('Voir <!-- zone-niveau x : a → b --> ici')).toBe(false)
    expect(isZoneMarker('<!-- zone-niveau sans fin')).toBe(false)
  })
})
