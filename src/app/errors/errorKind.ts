/**
 * Kinds of error a visitor can meet, each with its own colours of the
 * golden rosette: a page, course or subject not found; content that could
 * not be loaded (most often the network); the site updated meanwhile.
 */
export type ErrorKind = 'not-found' | 'network' | 'updated'
