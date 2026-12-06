/**
 * Who made the site (asked by Timmy on 2026-12-05): « Réalisé par
 * Marklhor », written small and in a pixel font, in the footer of the site, in
 * the head of every course and at the foot of every printed page. The
 * authors of the courses keep their own credit, read from the content.
 * The name is a setting of the admin, in config/site.json (identity.maker).
 */
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'

export const SITE_MAKER = SITE_SETTINGS.identity.maker

export const MAKER_CREDIT = `Réalisé par ${SITE_MAKER}`

/** The pixel font of the credit, Silkscreen (SIL Open Font License), with fallbacks. */
export const MAKER_FONT = 'Silkscreen, "JetBrains Mono Variable", monospace'
