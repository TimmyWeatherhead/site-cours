/**
 * The version of the page really on screen, written in it by the build. Read
 * online instead, it would always look up to date, and a failed update would
 * go unnoticed.
 */
export const SHOWN_VERSION_META = 'publication'

/** The version written in the page, or undefined in a page built without its content. */
export function readShownVersion(content: string | null | undefined): number | undefined {
  const version = Number(content ?? Number.NaN)
  return content !== '' && Number.isFinite(version) ? version : undefined
}
