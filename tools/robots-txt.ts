/**
 * Writes robots.txt from config/protection.json: each AI crawler is refused
 * the whole site, every other robot is let in. A crawler reads robots.txt at
 * the root of the domain only, so this file goes in the repository of the
 * root site (TimmyWeatherhead.github.io), not in the built site.
 *
 *   node tools/robots-txt.ts > robots.txt
 *
 * The sitemap is that of the site published on GitHub Pages by the owner and
 * the site repository of config/site.json.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { SITEMAP_FILE } from '../src/catalog/application/sitemap.ts'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'
import { robotsTxt } from '../src/protection/domain/aiOptOut.ts'
import { readProtectionSettings } from '../src/protection/domain/protectionSettings.ts'

const SETTINGS_FILE = 'config/protection.json'

const site = readSiteConfig(await readFile(resolve(SITE_CONFIG_FILE), 'utf8'))
const { settings, problems } = readProtectionSettings(
  JSON.parse(await readFile(resolve(SETTINGS_FILE), 'utf8')) as unknown,
)
if (problems.length > 0 || site.problems.length > 0) {
  console.error(site.problems.map((problem) => `${SITE_CONFIG_FILE} : ${problem}`).join('\n'))
  console.error(problems.map((problem) => `${SETTINGS_FILE} : ${problem}`).join('\n'))
  process.exit(1)
}
const { githubOwner, siteRepository } = site.config.identity
const sitemap = `https://${githubOwner.toLowerCase()}.github.io/${siteRepository}/${SITEMAP_FILE}`
process.stdout.write(robotsTxt(settings.aiCrawlers, sitemap))
