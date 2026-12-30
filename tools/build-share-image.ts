/**
 * Draws the image of the preview of a shared link (src/app/shareImage/
 * shareImage.ts) from the catalog of the built site, and
 * writes it at the root of the site, where the pages point (og:image).
 *
 *   node tools/build-share-image.ts [built site directory]
 *
 * Runs after `vite build`. The pages are drawn by the Chrome installed on the
 * machine (GitHub's runners have one), so no browser is downloaded; another
 * Chrome or Chromium can be named in the CHROME_PATH variable.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { siteImageHtml, type ShareImageSite } from '../src/app/shareImage/shareImage.ts'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import { SHARE_IMAGE, SHARE_IMAGE_SIZE } from '../src/catalog/application/pageMetadata.ts'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'

const TEXT_FONT = 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'
const COLOURS = 'src/app/styles/base.css'

const siteRoot = resolve(process.argv[2] ?? 'dist')
const catalog = JSON.parse(
  await readFile(resolve(siteRoot, CONTENT_FOLDER, CATALOG_FILE), 'utf8'),
) as CatalogDocument
const { config, problems } = readSiteConfig(await readFile(SITE_CONFIG_FILE, 'utf8'))
if (problems.length > 0) {
  console.error(`${SITE_CONFIG_FILE} : ${problems.join(' ; ')}`)
  process.exit(1)
}
const site: ShareImageSite = {
  name: config.identity.siteName,
  font: `data:font/woff2;base64,${(await readFile(TEXT_FONT)).toString('base64')}`,
  colours: await readFile(COLOURS, 'utf8'),
}
const html = siteImageHtml(catalog, site)

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: SHARE_IMAGE_SIZE })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: resolve(siteRoot, SHARE_IMAGE.file) })
} finally {
  await browser.close()
}
console.log(`Image de partage écrite : ${SHARE_IMAGE.file}.`)
