/**
 * Where the code of the site lives, shown in the « Sources » column of the
 * footer. Built from the identity of config/site.json.
 */
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import { siteLinks } from '../../config/siteConfig.ts'

const LINKS = siteLinks(SITE_SETTINGS.identity)

export const SOURCE_LINKS = [{ label: 'Le code du site', href: LINKS.site }] as const

/** Where to write to the author (9), chosen on 2026-12-28. */
export const CONTACT_LINK = LINKS.contact
export const CONTACT_EMAIL = SITE_SETTINGS.identity.contactEmail
