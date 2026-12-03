/**
 * Where to read a licence named in the root index.md (V16), for the link of
 * the footer. Only the Creative Commons licences are known, in their French
 * version; any other licence gets no link.
 */

/** « CC BY-SA 4.0 », « cc by 3.0 », « CC-BY-NC-ND 4.0 »… */
const CREATIVE_COMMONS = /^cc[\s-]+(by(?:-(?:nc|sa|nd)){0,2})\s+(\d\.\d)$/i
/** « CC0 », « CC0 1.0 ». */
const PUBLIC_DOMAIN = /^cc0(?:\s+1\.0)?$/i

export function licenceUrl(licence: string): string | null {
  const name = licence.trim().replace(/\s+/g, ' ')
  if (PUBLIC_DOMAIN.test(name)) return 'https://creativecommons.org/publicdomain/zero/1.0/deed.fr'
  const match = CREATIVE_COMMONS.exec(name)
  if (!match) return null
  const [, terms, version] = match
  return `https://creativecommons.org/licenses/${terms!.toLowerCase()}/${version}/deed.fr`
}
