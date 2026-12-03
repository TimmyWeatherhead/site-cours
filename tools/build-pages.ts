/**
 * Writes, in the built site, one page per address that can be opened
 * directly (see src/catalog/application/staticPages.ts), each with its own
 * metadata (pageMetadata.ts): GitHub Pages serves each course and subject
 * with the HTTP status 200, and search engines and shared links read its
 * title and description without running the application.
 *
 *   node tools/build-pages.ts [built site directory] [--site-url=<address>]
 *
 * Runs after `vite build` (default directory `dist`), which has copied the
 * content folder, catalog.json included, into the built site. The public
 * address of the site (`https://<owner>.github.io/<repository>/`) gives the
 * canonical address of each page; without it, no address is written.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import {
  pageMetadata,
  renderMetadata,
  siteNameOf,
  withMetadata,
} from '../src/catalog/application/pageMetadata.ts'
import { HOME_FILE, staticPages } from '../src/catalog/application/staticPages.ts'

const SITE_URL_OPTION = '--site-url='

const options = process.argv.slice(2)
const siteUrlOption = options.find((option) => option.startsWith(SITE_URL_OPTION))
const siteUrl = siteUrlOption?.slice(SITE_URL_OPTION.length).replace(/\/?$/, '/')
const siteRoot = resolve(options.find((option) => !option.startsWith('--')) ?? 'dist')

const template = await readFile(resolve(siteRoot, HOME_FILE), 'utf8')
const catalog = JSON.parse(
  await readFile(resolve(siteRoot, CONTENT_FOLDER, CATALOG_FILE), 'utf8'),
) as CatalogDocument
const siteName = siteNameOf(template)
if (siteName === undefined) {
  console.error(`${HOME_FILE} ne contient pas de balise <title> : le nom du site manque.`)
  process.exit(1)
}

const pages = staticPages(catalog)
for (const page of pages) {
  const metadata = pageMetadata(page, catalog, siteName)
  const target = resolve(siteRoot, page.file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(
    target,
    withMetadata(template, renderMetadata(metadata, { name: siteName, url: siteUrl })),
    'utf8',
  )
}
console.log(
  `Pages pré-générées : ${pages.length}${siteUrl === undefined ? ', sans adresse publique' : ` pour ${siteUrl}`}.`,
)
