/**
 * Draws the image of the preview of a shared link (src/app/shareImage/
 * shareImage.ts) from the catalog of the built site, and writes it at the
 * root of the site (partage.png), where every page points (og:image).
 *
 *   node tools/build-share-image.ts [built site directory]
 *
 * Runs after `vite build`. The page is drawn by the Chrome installed on the
 * machine (GitHub's runners have one), so no browser is downloaded; another
 * Chrome or Chromium can be named in the CHROME_PATH variable.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { shareImageHtml, shareImageText } from '../src/app/shareImage/shareImage.ts'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import { SHARE_IMAGE, siteNameOf } from '../src/catalog/application/pageMetadata.ts'
import { HOME_FILE } from '../src/catalog/application/staticPages.ts'

const TEXT_FONT = 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'

const siteRoot = resolve(process.argv[2] ?? 'dist')
const catalog = JSON.parse(
  await readFile(resolve(siteRoot, CONTENT_FOLDER, CATALOG_FILE), 'utf8'),
) as CatalogDocument
const siteName = catalog.name ?? siteNameOf(await readFile(resolve(siteRoot, HOME_FILE), 'utf8'))
if (siteName === undefined) {
  console.error(`Le nom du site manque : ni « nom » dans index.md, ni <title> dans ${HOME_FILE}.`)
  process.exit(1)
}
const font = `data:font/woff2;base64,${(await readFile(resolve(TEXT_FONT))).toString('base64')}`

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height },
  })
  await page.setContent(shareImageHtml(shareImageText(catalog, siteName), { text: font }))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: resolve(siteRoot, SHARE_IMAGE.file) })
} finally {
  await browser.close()
}
console.log(`Image de partage écrite : ${SHARE_IMAGE.file}.`)
