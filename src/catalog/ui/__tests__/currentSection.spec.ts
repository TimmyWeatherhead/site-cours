import { describe, expect, it } from 'vitest'
import { currentSection } from '../currentSection.ts'

const headings = [
  { anchor: 'intro', top: -400 },
  { anchor: 'classes', top: -50 },
  { anchor: 'heritage', top: 300 },
]

describe('currentSection', () => {
  it('is the last section whose heading has gone past the reading line', () => {
    expect(currentSection(headings, 80)).toBe('classes')
  })

  it('is the next section as soon as its heading reaches the reading line', () => {
    expect(currentSection(headings, 300)).toBe('heritage')
  })

  it('is the first section before any heading reaches the reading line', () => {
    expect(currentSection([{ anchor: 'intro', top: 500 }], 80)).toBe('intro')
  })

  it('is nothing for a course without sections', () => {
    expect(currentSection([], 80)).toBeUndefined()
  })
})
