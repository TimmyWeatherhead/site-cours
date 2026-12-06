/**
 * Word cloud at the end of a course (style 1 chosen by Timmy): the words
 * defined by a standard, sized by how often the course uses them, laid out on
 * a spiral around the most frequent one. The layout is pure and always the
 * same for the same words, so the cloud does not move from one visit to the
 * next and can be tested.
 */

export interface CloudWord {
  readonly id: string
  readonly label: string
  /** How often the course uses the word. */
  readonly weight: number
}

export interface CloudOptions {
  /** Width of the drawing, in the units of its view box. */
  readonly width: number
  readonly minFont: number
  readonly maxFont: number
  /** Average width of a character, as a share of the font size. */
  readonly charWidth: number
  /** Height of a line, as a share of the font size. */
  readonly lineHeight: number
  /** Free space kept around each word. */
  readonly padding: number
}

export interface PlacedWord {
  readonly id: string
  readonly label: string
  /** Centre of the word. */
  readonly x: number
  readonly y: number
  readonly size: number
  readonly width: number
  readonly height: number
}

export interface CloudLayout {
  readonly words: readonly PlacedWord[]
  /** Height of the drawing, the most frequent word in its middle. */
  readonly height: number
}

/** The spiral the words follow outward: a turn every 2π / step tries, flattened. */
const SPIRAL = {
  step: 0.3,
  growth: 2.5,
  stretchX: 1.6,
  stretchY: 0.8,
  maxTries: 6000,
} as const

/** Font size of a word: the square root keeps rare words readable. */
export function fontSizeFor(weight: number, maxWeight: number, options: CloudOptions): number {
  const share = maxWeight <= 0 ? 0 : Math.sqrt(Math.max(0, weight) / maxWeight)
  return options.minFont + (options.maxFont - options.minFont) * share
}

interface Box {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

const crosses = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

export function cloudLayout(words: readonly CloudWord[], options: CloudOptions): CloudLayout {
  if (words.length === 0) return { words: [], height: 0 }
  const maxWeight = Math.max(...words.map((word) => word.weight))
  const half = options.width / 2
  const ordered = words
    .map((word, index) => ({ word, index }))
    .sort((a, b) => b.word.weight - a.word.weight || a.index - b.index)
    .map(({ word }) => word)

  const boxes: Box[] = []
  const placed: PlacedWord[] = []
  for (const word of ordered) {
    const size = fontSizeFor(word.weight, maxWeight, options)
    const width = Math.min(
      options.width - 2 * options.padding,
      word.label.length * size * options.charWidth,
    )
    const height = size * options.lineHeight
    for (let attempt = 0; attempt < SPIRAL.maxTries; attempt++) {
      const angle = attempt * SPIRAL.step
      const radius = SPIRAL.growth * angle
      const x = radius * Math.cos(angle) * SPIRAL.stretchX
      const y = radius * Math.sin(angle) * SPIRAL.stretchY
      const box = {
        left: x - width / 2 - options.padding,
        right: x + width / 2 + options.padding,
        top: y - height / 2 - options.padding,
        bottom: y + height / 2 + options.padding,
      }
      if (box.left < -half || box.right > half) continue
      if (boxes.some((other) => crosses(box, other))) continue
      boxes.push(box)
      placed.push({ id: word.id, label: word.label, x, y, size, width, height })
      break
    }
  }

  const reach = Math.max(...boxes.map((box) => Math.max(-box.top, box.bottom)))
  return {
    words: placed.map((word) => ({ ...word, x: word.x + half, y: word.y + reach })),
    height: 2 * reach,
  }
}
