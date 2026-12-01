/**
 * Slug of a text: lowercase, without accents, words joined by single dashes.
 * `Avancé` -> `avance`, `Les classes : héritage` -> `les-classes-heritage`.
 *
 * Used to compare names written in different forms (a level declared as
 * `Avancé` and written `avance` in a course) and to build anchors.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
