import { describe, expect, it } from 'vitest'
import { DEVICES, fitScale, previewAddress } from '../devicePreview.ts'

describe('fitScale', () => {
  it('shrinks a device to the height available, never enlarges it', () => {
    expect(fitScale({ name: 'Téléphone', width: 390, height: 844 }, 422)).toBe(0.5)
    expect(fitScale({ name: 'Téléphone', width: 390, height: 844 }, 2000)).toBe(1)
  })
})

describe('previewAddress', () => {
  it('opens a page of the site from what is typed, with or without the first slash', () => {
    expect(previewAddress('cours/maths/integrales', '/')).toBe('/cours/maths/integrales')
    expect(previewAddress('/recherche?q=python', '/')).toBe('/recherche?q=python')
    expect(previewAddress('', '/site-cours/')).toBe('/site-cours/')
  })

  it('stays on the site: another site typed opens the home page', () => {
    expect(previewAddress('https://exemple.fr', '/')).toBe('/')
    expect(previewAddress('//exemple.fr', '/')).toBe('/')
  })
})

describe('DEVICES', () => {
  it('shows two smartphones and a tablet, in CSS pixels', () => {
    expect(DEVICES.map((device) => device.name)).toEqual([
      'iPhone 13 (390 × 844)',
      'Android, Pixel 7 (412 × 915)',
      'iPad mini (768 × 1024)',
    ])
  })
})
