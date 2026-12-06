import { describe, expect, it } from 'vitest'
import { createMotifs, readPalette, spiralPlace } from '../maintenanceScene.ts'

describe('createMotifs', () => {
  it('places the same motifs at each visit, every kind of course theme once at least', () => {
    const motifs = createMotifs(16)
    expect(createMotifs(16)).toEqual(motifs)
    expect(new Set(motifs.map((motif) => motif.kind)).size).toBe(8)
  })

  it('keeps every motif inside the page', () => {
    for (const motif of createMotifs(40)) {
      expect(motif.x).toBeGreaterThan(0)
      expect(motif.x).toBeLessThan(1)
      expect(motif.y).toBeGreaterThan(0)
      expect(motif.y).toBeLessThan(1)
    }
  })
})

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
