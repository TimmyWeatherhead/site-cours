/**
 * The name of the site, in the middle of the header (asked by Timmy on
 * 2026-12-14: « Mon site se nomme Timmy Weatherhead »). It is a setting of
 * the admin, in config/site.json (identity.siteName), apart from the author
 * of the courses (Cours/index.md, auteur), who keeps the credits and the
 * licence.
 */

/** The first word, written light, and the rest, written bold. */
export interface SiteNameParts {
  readonly first: string
  readonly last: string
}

const WORD_SEPARATOR = ' '

export function splitSiteName(name: string): SiteNameParts {
  const trimmed = name.trim()
  const space = trimmed.indexOf(WORD_SEPARATOR)
  return space < 0
    ? { first: '', last: trimmed }
    : { first: trimmed.slice(0, space), last: trimmed.slice(space + 1).trim() }
}
