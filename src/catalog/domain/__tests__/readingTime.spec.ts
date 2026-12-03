import { describe, expect, it } from 'vitest'
import { readingMinutes } from '../readingTime.ts'

const words = (count: number) => Array.from({ length: count }, () => 'mot').join(' ')

describe('readingMinutes', () => {
  it('reads 200 words of text a minute', () => {
    expect(readingMinutes([{ text: words(1000), code: '' }])).toBe(5)
  })

  it('reads code at half that pace, across every section', () => {
    expect(
      readingMinutes([
        { text: words(300), code: words(100) },
        { text: words(100), code: words(100) },
      ]),
    ).toBe(4)
  })

  it('never says less than one minute', () => {
    expect(readingMinutes([])).toBe(1)
    expect(readingMinutes([{ text: 'Bonjour', code: '' }])).toBe(1)
  })
})
