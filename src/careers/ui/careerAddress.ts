/**
 * The choices of the « Métiers » tab live in the address
 * (`/metiers?secteur=aeronautique&fonction=methodes&poste=technicien-superieur`),
 * so a roadmap can be shared or kept in the favourites.
 */
import type { LocationQuery } from 'vue-router'
import type { CareerGuideDocument, CareerSelection } from '../application/careerGuide.ts'

export const ADDRESS_KEYS = { sector: 'secteur', function: 'fonction', post: 'poste' } as const

type Query = LocationQuery | Readonly<Record<string, string | string[] | undefined>>

function single(query: Query, key: string): string | undefined {
  const value = query[key]
  return typeof value === 'string' ? value : undefined
}

/** The choices of the address; the first function and post when one is missing or unknown. */
export function selectionFromAddress(query: Query, guide: CareerGuideDocument): CareerSelection {
  const functions = guide.families.flatMap((family) => family.functions)
  const known = (ids: readonly { id: string }[], wanted: string | undefined) =>
    ids.some((candidate) => candidate.id === wanted) ? wanted : undefined
  const sector = known(guide.sectors, single(query, ADDRESS_KEYS.sector))
  return {
    ...(sector === undefined ? {} : { sector }),
    function: known(functions, single(query, ADDRESS_KEYS.function)) ?? functions[0]?.id ?? '',
    post: known(guide.posts, single(query, ADDRESS_KEYS.post)) ?? guide.posts[0]?.id ?? '',
  }
}

export function addressOfSelection(selection: CareerSelection): Record<string, string> {
  return {
    ...(selection.sector === undefined ? {} : { [ADDRESS_KEYS.sector]: selection.sector }),
    [ADDRESS_KEYS.function]: selection.function,
    [ADDRESS_KEYS.post]: selection.post,
  }
}
