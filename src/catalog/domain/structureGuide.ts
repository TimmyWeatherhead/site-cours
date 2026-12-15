/**
 * The reference document on the order and structure of a course, kept in
 * the Cours repository (asked by Timmy on 2026-12-14). It says, for each
 * element of a course, how it is written and how the site shows it. The
 * site checks that it still cites every element its rendering knows, so a
 * new block of the renderer comes with its place in the document.
 */

/** Where the document lives, from the root of the Cours repository. */
export const STRUCTURE_GUIDE_FILE =
  'guide-redaction/ordonnancement-structure-cours-pour-affichage-web.md'

/** The elements the guide does not cite, each once, in the order given. */
export function missingFromGuide(guide: string, elements: readonly string[]): string[] {
  return [...new Set(elements)].filter((element) => !guide.includes(element))
}
