/**
 * Writes, in the built site, one page per address that can be opened
 * directly (see src/catalog/application/staticPages.ts), each with its own
 * metadata (pageMetadata.ts), structured data (structuredData.ts) and, in its
 * body, its text and links (readableBody.ts), then
 * sitemap.xml (sitemap.ts), which lists the indexed ones, and the manifest
 * of the installable site (webManifest.ts). GitHub Pages
 * serves each course and subject with the HTTP status 200, and search
 * engines and shared links read its title and description without running
 * the application.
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
import {
  CATALOG_FILE,
  CONTENT_FOLDER,
  courseContentPath,
  SEARCH_INDEX_FILE,
} from '../src/catalog/application/contentDocuments.ts'
import type {
  CatalogDocument,
  CourseDocument,
  SearchIndexDocument,
} from '../src/catalog/application/contentDocuments.ts'
import {
  languageOf,
  pageMetadata,
  type PageMetadata,
  renderMetadata,
  siteNameOf,
  withMetadata,
} from '../src/catalog/application/pageMetadata.ts'
import {
  linkedCourses,
  readableBody,
  withReadableBody,
} from '../src/catalog/application/readableBody.ts'
import { renderSitemap, SITEMAP_FILE } from '../src/catalog/application/sitemap.ts'
import { HOME_FILE, staticPages } from '../src/catalog/application/staticPages.ts'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'
import { MANIFEST_FILE, webManifest } from '../src/app/offline/webManifest.ts'
import { renderStructuredData, structuredData } from '../src/catalog/application/structuredData.ts'

const SITE_URL_OPTION = '--site-url='

const options = process.argv.slice(2)
const siteUrlOption = options.find((option) => option.startsWith(SITE_URL_OPTION))
const siteUrl = siteUrlOption?.slice(SITE_URL_OPTION.length).replace(/\/?$/, '/')
const siteRoot = resolve(options.find((option) => !option.startsWith('--')) ?? 'dist')

const template = await readFile(resolve(siteRoot, HOME_FILE), 'utf8')
const catalog = JSON.parse(
  await readFile(resolve(siteRoot, CONTENT_FOLDER, CATALOG_FILE), 'utf8'),
) as CatalogDocument
// The `nom` of the root index.md, else the title of index.html.
const siteName = catalog.name ?? siteNameOf(template)
if (siteName === undefined) {
  console.error(`Le nom du site manque : ni « nom » dans index.md, ni <title> dans ${HOME_FILE}.`)
  process.exit(1)
}
const language = languageOf(template)
const base = siteUrl === undefined ? '/' : new URL(siteUrl).pathname

const readContent = async <T>(file: string): Promise<T> =>
  JSON.parse(await readFile(resolve(siteRoot, CONTENT_FOLDER, file), 'utf8')) as T
const searchIndex = await readContent<SearchIndexDocument>(SEARCH_INDEX_FILE)
const sectionsById = new Map(searchIndex.courses.map(({ id, sections }) => [id, sections]))
const lastChanges = new Map<string, string>()

const { config, problems } = readSiteConfig(await readFile(SITE_CONFIG_FILE, 'utf8'))
if (problems.length > 0) {
  console.error(`${SITE_CONFIG_FILE} : ${problems.join(' ; ')}`)
  process.exit(1)
}

const pages = staticPages(catalog, config)
const allMetadata: PageMetadata[] = []
for (const page of pages) {
  const metadata = pageMetadata(page, catalog, siteName)
  allMetadata.push(metadata)
  const course =
    page.kind === 'course'
      ? await readContent<CourseDocument>(courseContentPath(page.courseId))
      : undefined
  if (course?.updatedAt) lastChanges.set(metadata.path, course.updatedAt)
  const body = readableBody(
    page,
    catalog,
    base,
    course && {
      toc: course.toc,
      sections: sectionsById.get(course.id) ?? [],
      linkedCourses: linkedCourses(course.html),
    },
    metadata,
  )
  const target = resolve(siteRoot, page.file)
  await mkdir(dirname(target), { recursive: true })
  const tags = [
    renderMetadata(metadata, { name: config.identity.siteName, url: siteUrl }),
    // Structured data names pages by their public address: none without it.
    siteUrl === undefined
      ? ''
      : renderStructuredData(
          structuredData(page, catalog, {
            name: siteName,
            url: siteUrl,
            ...(language === undefined ? {} : { language }),
          }),
        ),
  ]
  await writeFile(
    target,
    withReadableBody(withMetadata(template, tags.filter((tag) => tag !== '').join('\n    ')), body),
    'utf8',
  )
}
await writeFile(
  resolve(siteRoot, MANIFEST_FILE),
  JSON.stringify(webManifest(config.identity.siteName, catalog.description, language), null, 2),
  'utf8',
)
// The sitemap lists public addresses: none without the address of the site.
if (siteUrl !== undefined) {
  await writeFile(
    resolve(siteRoot, SITEMAP_FILE),
    renderSitemap(allMetadata, siteUrl, lastChanges),
    'utf8',
  )
}
console.log(
  `Pages pré-générées : ${pages.length}${siteUrl === undefined ? ', sans adresse publique' : ` pour ${siteUrl}`}.`,
)
