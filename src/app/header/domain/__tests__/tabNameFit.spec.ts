import { describe, expect, it } from 'vitest'
import { fittedFontSize, tabInitial, tabNameForm } from '../tabNameFit.ts'

const sizes = { baseSize: 16, minSize: 12 }

describe('fittedFontSize', () => {
  it('keeps the full size when the name has room', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 16, available: 120, natural: 89 })).toBe(16)
  })

  it('shrinks the name just enough to fit the room left on the line', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 16, available: 80, natural: 100 })).toBe(12.8)
  })

  it('grows back to the full size when the room comes back', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 12.8, available: 200, natural: 80 })).toBe(16)
  })

  it('scales from the current size, since the width follows the font size', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 14, available: 91, natural: 98 })).toBe(13)
  })

  it('never goes under the smallest readable size', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 16, available: 40, natural: 100 })).toBe(12)
  })

  it('keeps the current size while the name is not laid out yet', () => {
    expect(fittedFontSize({ ...sizes, currentSize: 14, available: 0, natural: 0 })).toBe(14)
  })
})

describe('tabNameForm', () => {
  it('keeps the words while they fit, at worst at the smallest readable size', () => {
    expect(tabNameForm({ available: 120, natural: 89 })).toBe('words')
    expect(tabNameForm({ available: 75, natural: 100 })).toBe('words')
  })

  it('goes down to the initial once the smallest words would cover the site name', () => {
    expect(tabNameForm({ available: 74, natural: 100 })).toBe('initial')
    expect(tabNameForm({ available: 0, natural: 100 })).toBe('initial')
  })

  it('keeps the words while the name is not laid out yet', () => {
    expect(tabNameForm({ available: 0, natural: 0 })).toBe('words')
  })
})

describe('tabInitial', () => {
  it('names each tab by its first letter, like a drive: C:, P: and M:', () => {
    expect(['Cours', 'Parcours', 'Métiers'].map(tabInitial)).toEqual(['C:', 'P:', 'M:'])
  })
})
