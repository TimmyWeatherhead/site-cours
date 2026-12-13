/**
 * Applies the global settings of config/site.json to the built site.
 *
 *   node tools/apply-site-config.ts [built site directory] [--config=<file>]
 *
 * Runs last in deploy.yml, on the finished site (default directory `dist`).
 * With "maintenance": true, every page becomes the maintenance page; with
 * "printing": false, every page is marked so that it cannot be printed; with
 * "readingAloud": false, every page is marked so that it offers no reading
 * aloud. An
 * invalid file stops the publication (exit code 1): the site online stays
 * as it was, and the message says what to fix.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'
import {
  MAINTENANCE_PAGE,
  pagesToReplace,
} from '../src/maintenance/application/maintenancePages.ts'
import { withPrintingOff } from '../src/app/printing/printingLock.ts'
import { withReadingAloudOff } from '../src/speech/application/readingAloudSwitch.ts'

const CONFIG_OPTION = '--config='
const HTML_EXTENSION = '.html'

const options = process.argv.slice(2)
const configOption = options.find((option) => option.startsWith(CONFIG_OPTION))
const configFile = resolve(configOption?.slice(CONFIG_OPTION.length) ?? SITE_CONFIG_FILE)
const siteRoot = resolve(options.find((option) => !option.startsWith('--')) ?? 'dist')

const { config, problems } = readSiteConfig(await readFile(configFile, 'utf8'))
if (problems.length > 0) {
  console.error(`${relative(process.cwd(), configFile)} : ${problems.join(' ; ')}`)
  process.exit(1)
}

const entries = await readdir(siteRoot, { recursive: true, withFileTypes: true })
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(siteRoot, join(entry.parentPath, entry.name)).split(sep).join('/'))

if (!config.maintenance) {
  console.log('Réglages du site : site publié normalement.')
} else {
  const page = await readFile(join(siteRoot, MAINTENANCE_PAGE), 'utf8')
  const pages = pagesToReplace(files)
  await Promise.all(pages.map((file) => writeFile(join(siteRoot, file), page)))
  console.log(`Réglages du site : maintenance, ${pages.length} pages remplacées.`)
}

const pages = files.filter((file) => file.endsWith(HTML_EXTENSION))

/** Applies `mark` to every page of the built site. */
async function markPages(mark: (html: string) => string): Promise<void> {
  await Promise.all(
    pages.map(async (file) => {
      const path = join(siteRoot, file)
      await writeFile(path, mark(await readFile(path, 'utf8')))
    }),
  )
}

if (!config.printing) {
  await markPages(withPrintingOff)
  console.log(`Réglages du site : impression désactivée sur ${pages.length} pages.`)
}

if (!config.readingAloud) {
  await markPages(withReadingAloudOff)
  console.log(`Réglages du site : lecture à voix haute désactivée sur ${pages.length} pages.`)
}
