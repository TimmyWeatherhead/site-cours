import { describe, expect, it } from 'vitest'
import { cloudLayout, fontSizeFor, type CloudWord } from '../wordCloud.ts'

const OPTIONS = {
  width: 600,
  minFont: 14,
  maxFont: 44,
  charWidth: 0.6,
  lineHeight: 1.1,
  padding: 4,
} as const

const WORDS: CloudWord[] = [
  { id: 'aire', label: 'aire', weight: 51 },
  { id: 'vitesse', label: 'vitesse', weight: 32 },
  { id: 'integrale', label: 'intégrale', weight: 23 },
  { id: 'primitive', label: 'primitive', weight: 22 },
  { id: 'distance', label: 'distance', weight: 16 },
  { id: 'puissance', label: 'puissance', weight: 15 },
  { id: 'somme', label: 'somme', weight: 15 },
  { id: 'valeur-moyenne', label: 'valeur moyenne', weight: 7 },
  { id: 'derivee', label: 'dérivée', weight: 6 },
  { id: 'limite', label: 'limite', weight: 3 },
]

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

describe('fontSizeFor', () => {
  it('goes from the smallest size for the rarest word to the largest for the most frequent', () => {
    expect(fontSizeFor(51, 51, OPTIONS)).toBe(44)
    expect(fontSizeFor(0, 51, OPTIONS)).toBe(14)
    expect(fontSizeFor(32, 51, OPTIONS)).toBeGreaterThan(fontSizeFor(16, 51, OPTIONS))
  })
})

describe('cloudLayout', () => {
  const layout = cloudLayout(WORDS, OPTIONS)
  const boxes = layout.words.map((word) => ({
    x: word.x - word.width / 2,
    y: word.y - word.height / 2,
    w: word.width,
    h: word.height,
  }))

  it('places every word once, the most frequent in the middle and the largest', () => {
    expect(layout.words.map((word) => word.id).sort()).toEqual(WORDS.map((word) => word.id).sort())
    const first = layout.words.find((word) => word.id === 'aire')!
    expect(first.size).toBe(44)
    expect(first.x).toBeCloseTo(OPTIONS.width / 2, 0)
    expect(first.y).toBeCloseTo(layout.height / 2, 0)
  })

  it('never lets two words overlap', () => {
    boxes.forEach((box, i) =>
      boxes.slice(i + 1).forEach((other) => expect(overlaps(box, other)).toBe(false)),
    )
  })

  it('keeps the words inside the width and the height it gives', () => {
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.w).toBeLessThanOrEqual(OPTIONS.width)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.h).toBeLessThanOrEqual(layout.height)
    }
  })

  it('draws the same cloud each time', () => {
    expect(cloudLayout(WORDS, OPTIONS)).toEqual(layout)
  })

  it('gives an empty cloud for no word', () => {
    expect(cloudLayout([], OPTIONS)).toEqual({ words: [], height: 0 })
  })
})
