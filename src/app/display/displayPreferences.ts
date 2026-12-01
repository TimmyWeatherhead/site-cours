/**
 * Display choices of the visitor (V06): theme and text size, kept in the
 * browser only (no account). The page root carries them as
 * `data-theme` and `data-text-size`, read by the style sheet.
 */
export const THEMES = ['dark', 'light'] as const
export const TEXT_SIZES = ['small', 'normal', 'large'] as const

export type Theme = (typeof THEMES)[number]
export type TextSize = (typeof TEXT_SIZES)[number]

export interface DisplayPreferences {
  readonly theme: Theme
  readonly textSize: TextSize
}

export const DEFAULT_PREFERENCES: DisplayPreferences = { theme: 'dark', textSize: 'normal' }

export const DISPLAY_STORAGE_KEY = 'site-cours.affichage'

/** The part of `localStorage` used here, replaced in tests. */
export type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>

export function readDisplayPreferences(storage: PreferenceStorage): DisplayPreferences {
  let saved: Partial<Record<keyof DisplayPreferences, unknown>> = {}
  try {
    const parsed: unknown = JSON.parse(storage.getItem(DISPLAY_STORAGE_KEY) ?? '{}')
    if (typeof parsed === 'object' && parsed !== null) saved = parsed
  } catch {
    // Private browsing or a damaged save: the defaults apply.
  }
  return {
    theme: oneOf(THEMES, saved.theme) ?? DEFAULT_PREFERENCES.theme,
    textSize: oneOf(TEXT_SIZES, saved.textSize) ?? DEFAULT_PREFERENCES.textSize,
  }
}

export function saveDisplayPreferences(
  storage: PreferenceStorage,
  preferences: DisplayPreferences,
): void {
  try {
    storage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
}

export function applyDisplayPreferences(root: HTMLElement, preferences: DisplayPreferences): void {
  root.dataset.theme = preferences.theme
  root.dataset.textSize = preferences.textSize
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown): T | undefined {
  return allowed.find((candidate) => candidate === value)
}
