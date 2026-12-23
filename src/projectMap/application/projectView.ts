/**
 * The map as the page shows it for the choices of the visitor: the documents
 * of their kind of project, numbered in order and grouped by phase, each
 * phase ending with the decision that closes it.
 */
import {
  isNeeded,
  phaseWording,
  projectType,
  roleOf,
  type DocumentMap,
  type DocumentRole,
  type ProjectDocument,
  type ProjectScope,
  type ProjectSize,
  type ProjectType,
} from '../domain/documentMap.ts'

export interface ProjectChoices {
  readonly type?: string
  readonly size?: ProjectSize
  /** Only the documents this actor takes part in. */
  readonly actor?: string
  readonly decisiveOnly?: boolean
  readonly words?: string
}

export interface DocumentLine {
  readonly document: ProjectDocument
  /** Rank on the map of this project: filters hide lines, they never renumber them. */
  readonly number: number
  readonly decisive: boolean
  /** Role of the chosen actor. */
  readonly role?: DocumentRole
}

export interface PhaseView {
  readonly id: string
  readonly number: number
  readonly name: string
  readonly gate: {
    readonly name: string
    readonly question: string
    readonly decider: string
    readonly evidence: readonly DocumentLine[]
  }
  /** Every document of the phase for this project. */
  readonly all: readonly DocumentLine[]
  /** Those left by the filters. */
  readonly shown: readonly DocumentLine[]
}

export interface ProjectView {
  readonly scope: ProjectScope
  readonly type?: ProjectType
  readonly phases: readonly PhaseView[]
  /** Every document of this project, filters aside. */
  readonly lines: readonly DocumentLine[]
  readonly shownCount: number
}

export function projectView(map: DocumentMap, choices: ProjectChoices): ProjectView {
  const type = projectType(map, choices.type)
  const scope = type ?? map.general
  const need = { traits: scope.traits, ...(choices.size ? { size: choices.size } : {}) }
  const lines = map.documents
    .filter((document) => isNeeded(document, need))
    .map((document, index): DocumentLine => {
      const role = choices.actor === undefined ? undefined : roleOf(document, choices.actor)
      return {
        document,
        number: index + 1,
        decisive: scope.decisive.includes(document.id),
        ...(role ? { role } : {}),
      }
    })
  const lineOf = new Map(lines.map((line) => [line.document.id, line]))
  const words = foldText(choices.words ?? '')
    .split(/\s+/)
    .filter(Boolean)
  const isShown = (line: DocumentLine): boolean =>
    (choices.actor === undefined || line.role !== undefined) &&
    (!choices.decisiveOnly || line.decisive) &&
    words.every((word) =>
      foldText(`${line.document.title} ${line.document.purpose}`).includes(word),
    )

  const phases = map.phases.map((phase, index): PhaseView => {
    const { name, gateName, question } = phaseWording(phase, scope.traits)
    const all = lines.filter((line) => line.document.phase === phase.id)
    return {
      id: phase.id,
      number: index + 1,
      name,
      gate: {
        name: gateName,
        question,
        decider: phase.gate.decider,
        evidence: phase.gate.evidence.flatMap((id) => lineOf.get(id) ?? []),
      },
      all,
      shown: all.filter(isShown),
    }
  })
  return {
    scope,
    ...(type ? { type } : {}),
    phases,
    lines,
    shownCount: phases.reduce((sum, phase) => sum + phase.shown.length, 0),
  }
}

export interface DocumentSheet {
  readonly line: DocumentLine
  readonly inputs: readonly DocumentLine[]
  /** Documents written from this one. */
  readonly uses: readonly DocumentLine[]
  readonly previous?: DocumentLine
  readonly next?: DocumentLine
}

/** One document with its neighbours, all of them on the map of this project. */
export function documentSheet(view: ProjectView, id: string): DocumentSheet | undefined {
  const index = view.lines.findIndex((line) => line.document.id === id)
  const line = view.lines[index]
  if (!line) return undefined
  const previous = view.lines[index - 1]
  const next = view.lines[index + 1]
  return {
    line,
    inputs: view.lines.filter((other) => line.document.inputs.includes(other.document.id)),
    uses: view.lines.filter((other) => other.document.inputs.includes(id)),
    ...(previous ? { previous } : {}),
    ...(next ? { next } : {}),
  }
}

export interface ActorRow {
  readonly actor: DocumentMap['actors'][number]
  /** Documents the actor writes, one cell per phase of the view. */
  readonly cells: readonly (readonly DocumentLine[])[]
}

/** Who writes what, phase by phase; an actor who writes nothing shown has no row. */
export function actorRows(map: DocumentMap, view: ProjectView): ActorRow[] {
  return map.actors
    .map((actor) => ({
      actor,
      cells: view.phases.map((phase) =>
        phase.shown.filter((line) => line.document.author === actor.id),
      ),
    }))
    .filter((row) => row.cells.some((cell) => cell.length > 0))
}

/** Lower case, without accents, with straight apostrophes. */
function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/’/g, "'")
    .toLowerCase()
}
