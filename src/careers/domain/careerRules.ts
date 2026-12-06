/**
 * Conventions of the career profiles file of the content directory, the only
 * place where these French words live. The author writes them in
 * `metiers.md`; the code reads them from here.
 */

/** File of the career profiles, at the root of the content directory. */
export const CAREERS_FILE = 'metiers.md'

/** Word of the title « ## <word> : <name> » for each kind of choice. */
export const CAREER_KINDS = {
  sector: 'Secteur',
  function: 'Fonction',
  post: 'Poste',
} as const

export type CareerKind = keyof typeof CAREER_KINDS

/** Keys of the « - key : value » lines of an entry. */
export const CAREER_KEYS = {
  family: 'famille',
  /** Sub-domain of the family, e.g. « Acquisition » and « Production » in « Industrie ». */
  subfamily: 'sous-famille',
  description: 'description',
  targetGrade: 'classe visée',
  course: 'cours',
  upcoming: 'à venir',
} as const

export type CareerKey = keyof typeof CAREER_KEYS

/** Keys each kind of choice accepts. */
export const KEYS_BY_KIND: Readonly<Record<CareerKind, readonly CareerKey[]>> = {
  sector: ['description', 'course', 'upcoming'],
  function: ['family', 'subfamily', 'description', 'course', 'upcoming'],
  post: ['description', 'targetGrade', 'course', 'upcoming'],
}
