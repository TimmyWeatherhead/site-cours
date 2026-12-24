/**
 * The map as the page shows it for the choices of the visitor: the documents
 * of their kind of project, numbered in order and grouped by phase, each
 * phase ending with the decision that closes it.
 */
import {
  isNeeded,
  phaseWording,
  projectType,
  rolesOf,
  type Actor,
  type ActorGroup,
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
  /** Traits chosen one by one, in place of those of the kind of project. */
  readonly traits?: readonly string[]
  /** Only the documents this actor takes part in. */
  readonly actor?: string
  readonly decisiveOnly?: boolean
  readonly words?: string
}

export interface DocumentLine {
  readonly document: ProjectDocument
  /** Rank on the whole map: a document keeps its number in every kind of project. */
  readonly number: number
  readonly decisive: boolean
  /** What the chosen actor does with it. */
  readonly roles: readonly DocumentRole[]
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
  readonly traits: readonly string[]
  readonly phases: readonly PhaseView[]
  /** Every document of this project, filters aside. */
  readonly lines: readonly DocumentLine[]
  readonly shownCount: number
}

export function projectView(map: DocumentMap, choices: ProjectChoices): ProjectView {
  const type = projectType(map, choices.type)
  const scope = type ?? map.general
  const traits = choices.traits ?? scope.traits
  const need = { traits, ...(choices.size ? { size: choices.size } : {}) }
  const lines = map.documents
    .map((document, index): DocumentLine => ({
      document,
      number: index + 1,
      decisive: scope.decisive.includes(document.id),
      roles: choices.actor === undefined ? [] : rolesOf(document, choices.actor),
    }))
    .filter((line) => isNeeded(line.document, need))
  const lineOf = new Map(lines.map((line) => [line.document.id, line]))
  const words = foldText(choices.words ?? '')
    .split(/\s+/)
    .filter(Boolean)
  const isShown = (line: DocumentLine): boolean =>
    (choices.actor === undefined || line.roles.length > 0) &&
    (!choices.decisiveOnly || line.decisive) &&
    words.every((word) =>
      foldText(`${line.document.title} ${line.document.purpose}`).includes(word),
    )

  const phases = map.phases.map((phase, index): PhaseView => {
    const { name, gateName, question } = phaseWording(phase, traits)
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
    traits,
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

/** What an actor does in one phase. */
export interface ActorCell {
  readonly writes: readonly DocumentLine[]
  /** Documents of someone else that the actor approves. */
  readonly approves: readonly DocumentLine[]
  /** Documents of someone else that the actor helps to write. */
  readonly helps: readonly DocumentLine[]
}

/** An actor who writes more than this is not also shown as a helper: their row is full. */
const FEW_DOCUMENTS = 2

export interface ActorRow {
  readonly actor: Actor
  /** One cell per phase of the view. */
  readonly cells: readonly ActorCell[]
}

export interface ActorGroupRows {
  readonly group: ActorGroup
  readonly rows: readonly ActorRow[]
}

/** Who writes and approves what, team by team; an actor with nothing shown has no row. */
export function actorGroups(map: DocumentMap, view: ProjectView): ActorGroupRows[] {
  const lines = view.phases.flatMap((phase) => phase.shown)
  const rows = map.actors
    .map((actor): ActorRow => {
      const written = lines.filter((line) => line.document.author === actor.id).length
      return {
        actor,
        cells: view.phases.map(({ shown }) => ({
          writes: shown.filter((line) => line.document.author === actor.id),
          approves: shown.filter(
            ({ document }) => document.approver === actor.id && document.author !== actor.id,
          ),
          helps:
            written > FEW_DOCUMENTS
              ? []
              : shown.filter((line) => line.document.contributors.includes(actor.id)),
        })),
      }
    })
    .filter((row) =>
      row.cells.some((cell) => cell.writes.length + cell.approves.length + cell.helps.length > 0),
    )
  return map.groups
    .map((group) => ({ group, rows: rows.filter((row) => row.actor.group === group.id) }))
    .filter((group) => group.rows.length > 0)
}

/** Lower case, without accents, with straight apostrophes. */
function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/’/g, "'")
    .toLowerCase()
}
