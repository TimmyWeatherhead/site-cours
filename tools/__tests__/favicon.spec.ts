import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FRAME_STEPS, faviconSvg, frameFile } from '../../src/app/favicon/faviconMorph.ts'

describe('favicon images in public/', () => {
  it('are up to date with the drawing (npm run favicon writes them)', () => {
    for (let step = 0; step <= FRAME_STEPS; step++)
      expect(readFileSync(`public/${frameFile(step)}`, 'utf8'), `step ${step}`).toBe(
        faviconSvg(step / FRAME_STEPS),
      )
  })

  it('show the still cube in the tab before the site starts', () => {
    expect(readFileSync('index.html', 'utf8')).toMatch(
      /<link rel="icon" type="image\/svg\+xml" href="\/favicon\/morph-00.svg"\s*\/?>/,
    )
  })
})
