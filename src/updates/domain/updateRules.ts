/**
 * Settings of « Nouveautés » (the installed application announces a new
 * publication), in one place: the pace and the length are settings of the
 * admin (config/site.json, updates), the keys of the storage belong to the code.
 */
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'

export const UPDATE_RULES = {
  /** How often the open application asks whether a newer publication is online. */
  checkEveryMinutes: SITE_SETTINGS.updates.checkEveryMinutes,
  /** Lines shown in the sheet before « et N autres ». */
  maxLines: SITE_SETTINGS.updates.maxLines,
  /** Keys of the browser storage: the publication last seen, the update asked for. */
  seenStorageKey: 'site-cours.publication-vue',
  pendingStorageKey: 'site-cours.mise-a-jour-demandee',
} as const

export const MILLISECONDS_PER_MINUTE = 60_000
