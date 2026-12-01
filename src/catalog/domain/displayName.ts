/**
 * Display name derived from a folder or file slug, used when the folder's
 * `index.md` declares no name: `analyse-du-besoin` -> `Analyse du besoin`.
 *
 * Slugs carry no accents and no capitals, so the result is only a fallback:
 * an author who wants `Modélisation` or `UML` declares it in `index.md`.
 */
const SEPARATORS = /[-_]+/

export function displayNameFromSlug(slug: string): string {
  const words = slug.split(SEPARATORS).filter((word) => word !== '')
  const text = words.join(' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
