/**
 * What Timmy's home page shows of each kind of project, to choose one before
 * opening the map: its phases with how many documents each holds, and the
 * documents that decide of its success.
 */
import type { DocumentMap } from '../domain/documentMap.ts'
import { projectView } from './projectView.ts'

export const SUMMARIES_SCHEMA_VERSION = 1

export interface ProjectSummary {
  /** Kind of project, as in the address of the map; none for the general one. */
  readonly type?: string
  readonly scope: string
  readonly watch?: string
  readonly phases: readonly {
    readonly id: string
    readonly name: string
    readonly documentCount: number
  }[]
  readonly decisive: readonly string[]
}

export interface ProjectSummaries {
  readonly schemaVersion: number
  readonly projects: readonly ProjectSummary[]
}

export function projectSummaries(map: DocumentMap): ProjectSummaries {
  const types = map.domains.flatMap((domain) => domain.types)
  const summaryOf = (type?: string): ProjectSummary => {
    const view = projectView(map, type ? { type } : {})
    return {
      ...(type ? { type } : {}),
      scope: view.scope.scope,
      ...(view.type ? { watch: view.type.watch } : {}),
      phases: view.phases.map(({ id, name, all }) => ({ id, name, documentCount: all.length })),
      decisive: view.lines.filter((line) => line.decisive).map((line) => line.document.title),
    }
  }
  return {
    schemaVersion: SUMMARIES_SCHEMA_VERSION,
    projects: [summaryOf(), ...types.map((type) => summaryOf(type.id))],
  }
}
