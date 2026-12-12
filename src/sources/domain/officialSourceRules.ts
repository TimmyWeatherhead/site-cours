/**
 * Conventions of the content directory for the official texts a course
 * cites (curricula, decrees), the only place where these words live. The
 * registry is kept by the « sources » agent of the course repository.
 */

/** Registry of the official texts, relative to the root of the content directory. */
export const OFFICIAL_SOURCES_FILE = 'tools/official-sources.json'

/** Label in bold that opens the line of a course citing its official texts. */
export const PROGRAMME_LABEL = 'Programme officiel'

/** An official text is opened only from a secure web address. */
export const SECURE_ADDRESS = /^https:\/\/[^\s/]+(?:\/\S*)?$/

/** Name of the link icon, read by assistive technologies, then the citation. */
export const OPEN_TEXT_LABEL = 'Ouvrir le texte officiel'

/** Said after the label: the text opens in a new tab. */
export const NEW_TAB_NOTE = '(nouvel onglet)'
