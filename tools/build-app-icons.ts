/**
 * Draws the icons of the installed site (manifest.webmanifest, point 5) from
 * the first image of the tab icon (the cube): 192 and 512 px, plus a
 * « maskable » 512 px one whose cube stays inside the circle a phone may cut.
 *
 *   node tools/build-app-icons.ts
 *
 * Written to public/icons/ and committed, like the tab icon. The page is
 * drawn by the Chrome installed on the machine; another Chrome or Chromium
 * can be named in the CHROME_PATH variable.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { APP_ICONS } from '../src/app/offline/webManifest.ts'

const cube = await readFile(resolve('public/favicon/morph-00.svg'), 'utf8')
const BACKGROUND = '#14161a'

function iconHtml(size: number, maskable: boolean): string {
  // A maskable icon fills its square; the cube keeps to the middle 70 %.
  const inner = maskable ? Math.round(size * 0.7) : size
  return `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${maskable ? BACKGROUND : 'transparent'}">
<div style="width:${inner}px;height:${inner}px">${cube.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`
}

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
try {
  await mkdir(resolve('public/icons'), { recursive: true })
  for (const icon of APP_ICONS) {
    const size = Number(icon.sizes.split('x')[0])
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(iconHtml(size, icon.purpose === 'maskable'))
    await page.screenshot({ path: resolve('public', icon.src), omitBackground: true })
    await page.close()
  }
} finally {
  await browser.close()
}
console.log(`Icônes écrites : ${APP_ICONS.map((icon) => icon.src).join(', ')}.`)
