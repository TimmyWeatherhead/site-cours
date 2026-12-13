/**
 * Conventions of the content directory for reading levels, the only place
 * where these French words live. The author writes them in the courses; the
 * code reads them from here.
 */

/** Field of the root `index.md` that declares the school years, easiest first. */
export const GRADES_FIELD = 'classes'

/** Field of a course that gives its school year, e.g. `classe: terminale`. */
export const GRADE_FIELD = 'classe'

/** File of the shared glossary, at the root of the content directory. */
export const GLOSSARY_FILE = 'glossaire.md'

/** Keys of a glossary entry; any other key names the school year of a definition. */
export const GLOSSARY_KEYS = {
  /** Words of the text that the entry explains: `- formes : dérivée, dérivées`. */
  forms: 'formes',
  /** School year where the notion is learned: `- apprise en : Première`. */
  learnedAt: 'apprise en',
  /** Where the definition comes from (a standard), shown under it. */
  source: 'source',
  /** Web address of the page of that standard, opened from the link icon. */
  link: 'lien',
} as const

/** A link to a standard must be a secure web address. */
export const GLOSSARY_LINK_PATTERN = /^https:\/\/\S+$/

/** Separator of the forms of an entry. */
export const FORMS_SEPARATOR = ','

/** Bold label of the course header that lists the courses to read before: `**Vient de**`. */
export const PREREQUISITES_LABEL = 'Vient de'

/** A section whose title starts with this word is folded below the year of the course. */
export const DEEP_SECTION_PREFIX = 'Approfondissement'

/**
 * A course can be read at its own year and at this many years before it, as
 * its passages adapted to the level (`::: niveau`) are written from two years
 * below the course up to the course (Cours: tools/format-rules.json,
 * level_text.lowest_offset).
 */
export const LOWEST_READING_OFFSET = 2
