import { describe, expect, it } from 'vitest'
import { drawOnceReady } from '../firstPaint.ts'

describe('first paint of the built page', () => {
  it('waits for the script, which knows the theme chosen: no dark flash before a light page', () => {
    const page = '<head><script type="module" crossorigin src="/assets/index-a.js"></script></head>'
    expect(drawOnceReady(page)).toBe(
      '<head><script type="module" blocking="render" crossorigin src="/assets/index-a.js"></script></head>',
    )
  })
})
