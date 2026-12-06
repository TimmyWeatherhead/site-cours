/**
 * Applies the global settings of config/site.json to the built site.
 *
 *   node tools/apply-site-config.ts [built site directory] [--config=<file>]
 *
 * Runs last in deploy.yml, on the finished site (default directory `dist`).
 * With "maintenance": true, every page becomes the maintenance page. An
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

const CONFIG_OPTION = '--config='

const options = process.argv.slice(2)
const configOption = options.find((option) => option.startsWith(CONFIG_OPTION))
const configFile = resolve(configOption?.slice(CONFIG_OPTION.length) ?? SITE_CONFIG_FILE)
const siteRoot = resolve(options.find((option) => !option.startsWith('--')) ?? 'dist')

const { config, problems } = readSiteConfig(await readFile(configFile, 'utf8'))
if (problems.length > 0) {
  console.error(`${relative(process.cwd(), configFile)} : ${problems.join(' ; ')}`)
  process.exit(1)
}

if (!config.maintenance) {
  console.log('Réglages du site : site publié normalement.')
} else {
  const entries = await readdir(siteRoot, { recursive: true, withFileTypes: true })
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(siteRoot, join(entry.parentPath, entry.name)).split(sep).join('/'))
  const page = await readFile(join(siteRoot, MAINTENANCE_PAGE), 'utf8')
  const pages = pagesToReplace(files)
  await Promise.all(pages.map((file) => writeFile(join(siteRoot, file), page)))
  console.log(`Réglages du site : maintenance, ${pages.length} pages remplacées.`)
}
