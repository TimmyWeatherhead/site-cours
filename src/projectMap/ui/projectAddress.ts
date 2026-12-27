/**
 * The choices of the page live in the address
 * (`/projet-industriel?type=retrofit&acteur=hse&document=fat-report`), so a
 * map can be shared, and the « back » button of a phone closes a document.
 */
import type { LocationQuery } from 'vue-router'
import type { DocumentMap, ProjectSize } from '../domain/documentMap.ts'
import { projectType } from '../domain/documentMap.ts'
import type { ProjectChoices } from '../application/projectView.ts'

export const PROJECT_ADDRESS_KEYS = {
  type: 'type',
  size: 'taille',
  actor: 'acteur',
  decisiveOnly: 'decisifs',
  traits: 'avec',
  document: 'document',
  gate: 'jalon',
  phase: 'etape',
} as const

const SIZE_WORDS: Readonly<Record<ProjectSize, string>> = {
  small: 'petit',
  medium: 'moyen',
  large: 'grand',
}
const YES = 'oui'
const TRAIT_SEPARATOR = '.'

export interface ProjectAddress extends Omit<ProjectChoices, 'words'> {
  readonly document?: string
  /** Phase whose gate is open. */
  readonly gate?: string
  /** Phase whose documents are listed. */
  readonly phase?: string
}

/** The known choices of the address; a wrong one is left out. */
export function choicesFromAddress(query: LocationQuery, map: DocumentMap): ProjectAddress {
  const value = (key: string) => {
    const found = query[key]
    return typeof found === 'string' ? found : undefined
  }
  const type = projectType(map, value(PROJECT_ADDRESS_KEYS.type))?.id
  const size = (Object.keys(SIZE_WORDS) as ProjectSize[]).find(
    (id) => SIZE_WORDS[id] === value(PROJECT_ADDRESS_KEYS.size),
  )
  const known = (items: readonly { readonly id: string }[], key: string) =>
    items.find((item) => item.id === value(key))?.id
  const actor = known(map.actors, PROJECT_ADDRESS_KEYS.actor)
  const gate = known(map.phases, PROJECT_ADDRESS_KEYS.gate)
  const phase = known(map.phases, PROJECT_ADDRESS_KEYS.phase)
  const wanted = value(PROJECT_ADDRESS_KEYS.traits)?.split(TRAIT_SEPARATOR)
  const traits = map.traits.map((trait) => trait.id).filter((id) => wanted?.includes(id))
  const document = known(map.documents, PROJECT_ADDRESS_KEYS.document)
  return {
    ...(type ? { type } : {}),
    ...(size ? { size } : {}),
    ...(actor ? { actor } : {}),
    ...(value(PROJECT_ADDRESS_KEYS.decisiveOnly) === YES ? { decisiveOnly: true } : {}),
    ...(wanted ? { traits } : {}),
    ...(document ? { document } : {}),
    ...(gate ? { gate } : {}),
    ...(phase ? { phase } : {}),
  }
}

export function addressOfChoices(choices: ProjectAddress): Record<string, string> {
  return {
    ...(choices.type ? { [PROJECT_ADDRESS_KEYS.type]: choices.type } : {}),
    ...(choices.size ? { [PROJECT_ADDRESS_KEYS.size]: SIZE_WORDS[choices.size] } : {}),
    ...(choices.actor ? { [PROJECT_ADDRESS_KEYS.actor]: choices.actor } : {}),
    ...(choices.decisiveOnly ? { [PROJECT_ADDRESS_KEYS.decisiveOnly]: YES } : {}),
    ...(choices.traits
      ? { [PROJECT_ADDRESS_KEYS.traits]: choices.traits.join(TRAIT_SEPARATOR) }
      : {}),
    ...(choices.document ? { [PROJECT_ADDRESS_KEYS.document]: choices.document } : {}),
    ...(choices.phase ? { [PROJECT_ADDRESS_KEYS.phase]: choices.phase } : {}),
    ...(choices.gate ? { [PROJECT_ADDRESS_KEYS.gate]: choices.gate } : {}),
  }
}
