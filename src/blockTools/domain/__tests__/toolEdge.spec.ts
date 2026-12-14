import { describe, expect, it } from 'vitest'
import { toolEdge } from '../toolEdge.ts'

describe('toolEdge', () => {
  it('puts the buttons of a block at its top right when that corner is free', () => {
    expect(toolEdge({ topRightHeld: false })).toBe('top')
  })

  it('puts them at the bottom right when the top right corner already has buttons', () => {
    expect(toolEdge({ topRightHeld: true })).toBe('bottom')
  })
})
