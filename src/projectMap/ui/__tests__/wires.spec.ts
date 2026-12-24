import { describe, expect, it } from 'vitest'
import { wirePath, type Box } from '../wires.ts'

const box = (left: number, top: number): Box => ({
  left,
  top,
  right: left + 100,
  bottom: top + 40,
})

describe('wires', () => {
  it('leaves by the right and arrives on the left of a later document', () => {
    const path = wirePath(box(0, 0), box(200, 100))
    expect(path.startsWith('M100,20H')).toBe(true)
    expect(path.endsWith('H195')).toBe(true)
  })

  it('goes straight down to the document just below', () => {
    expect(wirePath(box(0, 0), box(0, 50))).toBe('M50,40V45')
  })

  it('goes round by the left when the document is further down the same column', () => {
    const path = wirePath(box(20, 0), box(20, 200))
    expect(path.startsWith('M20,20H')).toBe(true)
    expect(path.endsWith('H15')).toBe(true)
  })

  it('sets apart the lines that arrive side by side', () => {
    expect(wirePath(box(0, 0), box(200, 100), 1)).not.toBe(wirePath(box(0, 0), box(200, 100), 0))
  })

  it('keeps finite numbers when the two documents are level', () => {
    expect(wirePath(box(0, 0), box(200, 0))).not.toMatch(/NaN|Infinity/)
  })
})
