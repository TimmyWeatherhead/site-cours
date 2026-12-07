/**
 * Where the sources of the site live, shown in the « Sources » column of the
 * footer. Built from the identity of config/site.json, the same repository
 * of the courses that the deployment (deploy.yml) reads.
 */
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import { siteLinks } from '../../config/siteConfig.ts'

const LINKS = siteLinks(SITE_SETTINGS.identity)

export const SOURCE_LINKS = [
  { label: 'Les cours sur GitHub', href: LINKS.courses },
  { label: 'Le code du site', href: LINKS.site },
] as const

/** Where to write to the author (9): the issues of the course repository. */
export const CONTACT_LINK = LINKS.contact

/** A file of the course repository on GitHub, on its default branch (HEAD). */
export function courseFileLink(path: string): string {
  return `${LINKS.courses}/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`
}
