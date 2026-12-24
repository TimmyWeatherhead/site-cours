/**
 * The documents of an industrial project: who writes each one, who approves
 * it, when it comes, and what it is written from. A map that breaks one of
 * its rules is refused, so a page never shows a document that leads nowhere.
 */

export type ProjectSize = 'small' | 'medium' | 'large'

/**
 * What an AI assistant can do for a document: write a first version, prepare
 * the outline of what only the workshop can tell, or check what another
 * company wrote.
 */
export type AssistantTask = 'draft' | 'prepare' | 'check'

export interface ActorGroup {
  readonly id: string
  readonly name: string
  readonly role: string
}

export interface Actor {
  readonly id: string
  readonly group: string
  readonly name: string
  /** For the narrow columns of the exchanges table. */
  readonly shortName: string
}

/** When a document is needed; without a condition, it always is. */
export interface DocumentCondition {
  readonly sizes?: readonly ProjectSize[]
  /** Traits the project must all have. */
  readonly all?: readonly string[]
  /** Traits of which the project must have at least one. */
  readonly any?: readonly string[]
}

export interface ProjectDocument {
  readonly id: string
  readonly phase: string
  readonly title: string
  readonly purpose: string
  readonly author: string
  readonly approver: string
  readonly contributors: readonly string[]
  readonly recipients: readonly string[]
  /** Documents it is written from. */
  readonly inputs: readonly string[]
  readonly assistant: AssistantTask
  /** Courses that help to write it, most useful first. */
  readonly courses: readonly string[]
  readonly when?: DocumentCondition
  readonly deadline?: string
}

export interface Gate {
  readonly name: string
  readonly question: string
  readonly decider: string
  /** Documents that prove the answer. */
  readonly evidence: readonly string[]
}

/** Other words for a phase, when the project lacks a trait. */
export interface PhaseVariant {
  readonly without: string
  readonly name: string
  readonly gateName: string
  readonly question: string
}

export interface Phase {
  readonly id: string
  readonly name: string
  readonly gate: Gate
  readonly variant?: PhaseVariant
}

export interface Trait {
  readonly id: string
  readonly name: string
}

/** What a kind of project changes on the map. */
export interface ProjectScope {
  readonly name: string
  readonly scope: string
  readonly traits: readonly string[]
  /** Documents that decide of the success of this kind of project. */
  readonly decisive: readonly string[]
}

export interface ProjectType extends ProjectScope {
  readonly id: string
  readonly watch: string
}

export interface ProjectDomain {
  readonly id: string
  readonly name: string
  /** What the company looks for with these projects. */
  readonly aim: string
  readonly types: readonly ProjectType[]
}

/** A course of the site, and what it brings to a project. */
export interface HelpfulCourse {
  readonly id: string
  readonly why: string
}

export interface DocumentMap {
  readonly groups: readonly ActorGroup[]
  readonly actors: readonly Actor[]
  readonly phases: readonly Phase[]
  /** In the order of the project. */
  readonly documents: readonly ProjectDocument[]
  readonly traits: readonly Trait[]
  readonly general: ProjectScope
  readonly domains: readonly ProjectDomain[]
  /** The documents that lead from the need to production, each written from the one before. */
  readonly mainThread: readonly string[]
  readonly courses: readonly HelpfulCourse[]
}

/** The project of the visitor; without a size, every size is shown. */
export interface ProjectNeed {
  readonly traits: readonly string[]
  readonly size?: ProjectSize
}

export type DocumentRole = 'author' | 'approver' | 'contributor' | 'recipient'

export class InvalidDocumentMap extends Error {}

export function isNeeded(document: ProjectDocument, need: ProjectNeed): boolean {
  const { sizes, all = [], any } = document.when ?? {}
  if (sizes && need.size && !sizes.includes(need.size)) return false
  if (!all.every((trait) => need.traits.includes(trait))) return false
  return !any || any.some((trait) => need.traits.includes(trait))
}

/** What an actor does with a document; the author first, as an author may also approve. */
export function rolesOf(document: ProjectDocument, actor: string): DocumentRole[] {
  const actorsOf: Readonly<Record<DocumentRole, readonly string[]>> = {
    author: [document.author],
    approver: [document.approver],
    contributor: document.contributors,
    recipient: document.recipients,
  }
  return (Object.keys(actorsOf) as DocumentRole[]).filter((role) => actorsOf[role].includes(actor))
}

/** The domain of a project type. */
export function projectDomain(
  map: DocumentMap,
  type: string | undefined,
): ProjectDomain | undefined {
  return map.domains.find((domain) => domain.types.some((candidate) => candidate.id === type))
}

export function projectType(map: DocumentMap, id: string | undefined): ProjectType | undefined {
  return map.domains.flatMap((domain) => domain.types).find((type) => type.id === id)
}

export function phaseWording(
  phase: Phase,
  traits: readonly string[],
): { readonly name: string; readonly gateName: string; readonly question: string } {
  const { variant, gate } = phase
  return variant && !traits.includes(variant.without)
    ? { name: variant.name, gateName: variant.gateName, question: variant.question }
    : { name: phase.name, gateName: gate.name, question: gate.question }
}

/** The map itself once every rule is checked; the broken rule otherwise. */
export function checkedDocumentMap(map: DocumentMap): DocumentMap {
  const groups = uniqueIds('group', map.groups)
  const actors = uniqueIds('actor', map.actors)
  const phases = uniqueIds('phase', map.phases)
  const traits = uniqueIds('trait', map.traits)
  uniqueIds('document', map.documents)
  const courses = uniqueIds('course', map.courses)
  uniqueIds('project type', [
    ...map.domains,
    ...map.domains.flatMap((domain): readonly { id: string }[] => domain.types),
  ])
  for (const actor of map.actors) known('group', groups, actor.group, actor.id)

  const phaseOf = new Map<string, number>()
  for (const document of map.documents) {
    const { id, when } = document
    const phase = known('phase', phases, document.phase, id)
    const others = [document.approver, ...document.contributors, ...document.recipients]
    for (const actor of [document.author, ...others]) known('actor', actors, actor, id)
    for (const trait of [...(when?.all ?? []), ...(when?.any ?? [])])
      known('trait', traits, trait, id)
    for (const course of document.courses) known('course', courses, course, id)
    for (const input of document.inputs) {
      if (known('earlier document', phaseOf, input, id) > phase) {
        throw new InvalidDocumentMap(`${id}: ${input} comes from a later phase`)
      }
    }
    phaseOf.set(id, phase)
  }

  for (const [rank, phase] of map.phases.entries()) {
    known('actor', actors, phase.gate.decider, phase.id)
    for (const id of phase.gate.evidence) {
      if (known('document', phaseOf, id, phase.id) > rank) {
        throw new InvalidDocumentMap(`${phase.id}: its gate needs ${id}, written later`)
      }
    }
  }

  const byId = new Map(map.documents.map((document) => [document.id, document]))
  for (const [index, id] of map.mainThread.entries()) {
    known('document', phaseOf, id, 'main thread')
    const before = map.mainThread[index - 1]
    if (before !== undefined && !byId.get(id)?.inputs.includes(before)) {
      throw new InvalidDocumentMap(`main thread: ${id} is not written from ${before}`)
    }
  }
  for (const scope of [map.general, ...map.domains.flatMap((domain) => domain.types)]) {
    for (const trait of scope.traits) known('trait', traits, trait, scope.name)
    for (const id of scope.decisive) {
      const document = byId.get(id)
      if (!document || !isNeeded(document, scope)) {
        throw new InvalidDocumentMap(`${scope.name}: ${id} is decisive but not on its map`)
      }
    }
  }
  return map
}

function uniqueIds(kind: string, items: readonly { readonly id: string }[]): Map<string, number> {
  const ranks = new Map<string, number>()
  for (const [rank, { id }] of items.entries()) {
    if (ranks.has(id)) throw new InvalidDocumentMap(`${kind} written twice: ${id}`)
    ranks.set(id, rank)
  }
  return ranks
}

function known(kind: string, ranks: ReadonlyMap<string, number>, id: string, by: string): number {
  const rank = ranks.get(id)
  if (rank === undefined) throw new InvalidDocumentMap(`${by}: unknown ${kind} ${id}`)
  return rank
}
