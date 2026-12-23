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
  document: 'document',
} as const

const SIZE_WORDS: Readonly<Record<ProjectSize, string>> = {
  small: 'petit',
  medium: 'moyen',
  large: 'grand',
}
const YES = 'oui'

export interface ProjectAddress extends Omit<ProjectChoices, 'words'> {
  readonly document?: string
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
  const document = known(map.documents, PROJECT_ADDRESS_KEYS.document)
  return {
    ...(type ? { type } : {}),
    ...(size ? { size } : {}),
    ...(actor ? { actor } : {}),
    ...(value(PROJECT_ADDRESS_KEYS.decisiveOnly) === YES ? { decisiveOnly: true } : {}),
    ...(document ? { document } : {}),
  }
}

export function addressOfChoices(choices: ProjectAddress): Record<string, string> {
  return {
    ...(choices.type ? { [PROJECT_ADDRESS_KEYS.type]: choices.type } : {}),
    ...(choices.size ? { [PROJECT_ADDRESS_KEYS.size]: SIZE_WORDS[choices.size] } : {}),
    ...(choices.actor ? { [PROJECT_ADDRESS_KEYS.actor]: choices.actor } : {}),
    ...(choices.decisiveOnly ? { [PROJECT_ADDRESS_KEYS.decisiveOnly]: YES } : {}),
    ...(choices.document ? { [PROJECT_ADDRESS_KEYS.document]: choices.document } : {}),
  }
}
