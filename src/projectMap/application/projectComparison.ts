/** The kinds of project beside the general map: what each one adds and takes away. */
import {
  isNeeded,
  type DocumentMap,
  type ProjectDocument,
  type ProjectDomain,
  type ProjectType,
} from '../domain/documentMap.ts'

export interface ScopeDifference {
  readonly total: number
  readonly added: readonly ProjectDocument[]
  readonly removed: readonly ProjectDocument[]
}

export function differenceWithGeneral(
  map: DocumentMap,
  traits: readonly string[],
): ScopeDifference {
  const here = map.documents.filter((document) => isNeeded(document, { traits }))
  const general = map.documents.filter((document) => isNeeded(document, map.general))
  return {
    total: here.length,
    added: here.filter((document) => !general.includes(document)),
    removed: general.filter((document) => !here.includes(document)),
  }
}

export interface DomainComparison {
  readonly domain: ProjectDomain
  readonly types: readonly {
    readonly type: ProjectType
    readonly difference: ScopeDifference
  }[]
}

export function compareProjects(map: DocumentMap): DomainComparison[] {
  return map.domains.map((domain) => ({
    domain,
    types: domain.types.map((type) => ({
      type,
      difference: differenceWithGeneral(map, type.traits),
    })),
  }))
}
