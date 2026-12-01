/**
 * Writes the images of the tab icon in public/favicon/, one per step from the
 * cube to the sphere: `npm run favicon` after changing the drawing
 * (src/app/favicon/faviconMorph.ts). A test checks they are up to date.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { FRAME_STEPS, faviconSvg, frameFile } from '../src/app/favicon/faviconMorph.ts'

mkdirSync('public/favicon', { recursive: true })
for (let step = 0; step <= FRAME_STEPS; step++)
  writeFileSync(`public/${frameFile(step)}`, faviconSvg(step / FRAME_STEPS))
console.log(`${FRAME_STEPS + 1} images written in public/favicon/.`)
