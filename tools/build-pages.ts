/**
 * Writes, in the built site, one copy of index.html per address that can be
 * opened directly (see src/catalog/application/staticPages.ts), so GitHub
 * Pages serves each course and subject with the HTTP status 200.
 *
 *   node tools/build-pages.ts [built site directory]
 *
 * Runs after `vite build` (default directory `dist`), which has copied the
 * content folder, catalog.json included, into the built site.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import { staticPages } from '../src/catalog/application/staticPages.ts'

const siteRoot = resolve(process.argv[2] ?? 'dist')
const page = await readFile(resolve(siteRoot, 'index.html'), 'utf8')
const catalog = JSON.parse(
  await readFile(resolve(siteRoot, CONTENT_FOLDER, CATALOG_FILE), 'utf8'),
) as CatalogDocument

const pages = staticPages(catalog)
for (const { file } of pages) {
  const target = resolve(siteRoot, file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, page, 'utf8')
}
console.log(`Pages pré-générées : ${pages.length}.`)
