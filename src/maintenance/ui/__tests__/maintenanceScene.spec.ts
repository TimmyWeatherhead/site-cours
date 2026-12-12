import { describe, expect, it } from 'vitest'
import { SPIRAL } from '../../domain/maintenanceRules.ts'
import { readPalette, spiralPlace, spiralTurn } from '../maintenanceScene.ts'

describe('readPalette', () => {
  it('takes the colours of the current theme from the CSS variables', () => {
    const root = document.createElement('div')
    root.style.setProperty('--color-accent', '#7cb7ff')
    root.style.setProperty('--color-yellow', ' #e5c07b ')
    document.body.append(root)
    const palette = readPalette(root)
    expect(palette.accent).toBe('#7cb7ff')
    expect(palette.yellow).toBe('#e5c07b')
    root.remove()
  })
})

describe('spiralPlace', () => {
  it('draws the spiral beside the text on a wide screen, inside the page', () => {
    const place = spiralPlace(1360, 860)
    expect(place.x).toBeGreaterThan(680)
    expect(place.x + place.radius * 1.15).toBeLessThan(1360)
    expect(place.radius * 1.15).toBeLessThan(430)
  })

  it('draws it above the text on a smartphone', () => {
    const place = spiralPlace(390, 844)
    expect(place.x).toBe(195)
    expect(place.y + place.radius * 1.15).toBeLessThan(844 / 2)
  })
})

describe('spiralTurn', () => {
  it('turns the spiral once in the set time, slowly', () => {
    expect(spiralTurn(SPIRAL.turnSeconds, false)).toBeCloseTo(2 * Math.PI, 9)
    expect(spiralTurn(1, false)).toBeLessThan(0.05)
  })

  it('keeps it still when the visitor asks for reduced motion', () => {
    expect(spiralTurn(42, true)).toBe(0)
  })
})
