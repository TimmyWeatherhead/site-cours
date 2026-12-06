/**
 * Settings of « Nouveautés » (the installed application announces a new
 * publication), in one place.
 */
export const UPDATE_RULES = {
  /** How often the open application asks whether a newer publication is online. */
  checkEveryMinutes: 30,
  /** Lines shown in the sheet before « et N autres ». */
  maxLines: 8,
  /** Keys of the browser storage: the publication last seen, the update asked for. */
  seenStorageKey: 'site-cours.publication-vue',
  pendingStorageKey: 'site-cours.mise-a-jour-demandee',
} as const

export const MILLISECONDS_PER_MINUTE = 60_000
