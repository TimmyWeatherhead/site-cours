import { describe, expect, it } from 'vitest'
import { actorGroups, documentSheet, projectView, type DocumentLine } from '../projectView.ts'
import { smallProjectMap } from './smallProjectMap.ts'

const ids = (lines: readonly DocumentLine[]) => lines.map((line) => line.document.id)

describe('project view', () => {
  it('shows the general map without a type, numbered as on the whole map', () => {
    const view = projectView(smallProjectMap, {})
    expect(ids(view.lines)).toEqual(['need-statement', 'test-report'])
    expect(view.lines.map((line) => line.number)).toEqual([1, 3])
    expect(view.lines.map((line) => line.decisive)).toEqual([false, true])
    expect(view.type).toBeUndefined()
  })

  it('adapts the documents and the words of the phases to the kind of project', () => {
    const view = projectView(smallProjectMap, { type: 'scrap' })
    expect(ids(view.lines)).toEqual(['need-statement', 'disposal-proof'])
    expect(view.phases.map((phase) => phase.name)).toEqual(['Besoin', 'Fin des travaux'])
    expect(view.phases[1]?.gate.evidence).toEqual([])
  })

  it('takes the traits chosen one by one before those of the kind of project', () => {
    const view = projectView(smallProjectMap, { type: 'scrap', traits: ['run', 'scrapping'] })
    expect(view.lines).toHaveLength(3)
    expect(view.phases[1]?.name).toBe('Mise en service')
  })

  it('filters by actor, decisive document and words, and keeps the numbers', () => {
    const shown = (choices: Parameters<typeof projectView>[1]) =>
      projectView(smallProjectMap, choices).phases.flatMap((phase) => phase.shown)
    expect(shown({ actor: 'lead' }).map((line) => line.roles)).toEqual([['recipient'], ['author']])
    expect(shown({ decisiveOnly: true }).map((line) => line.number)).toEqual([3])
    expect(ids(shown({ words: 'BESOIN moyen' }))).toEqual(['test-report'])
    expect(ids(shown({ words: "d'essais" }))).toEqual(['test-report'])
  })

  it('links a document to the ones of this project only', () => {
    const view = projectView(smallProjectMap, {})
    const sheet = documentSheet(view, 'test-report')
    expect(ids(sheet?.inputs ?? [])).toEqual(['need-statement'])
    expect(sheet?.previous?.document.id).toBe('need-statement')
    expect(sheet?.next).toBeUndefined()
    expect(ids(documentSheet(view, 'need-statement')?.uses ?? [])).toEqual(['test-report'])
    expect(documentSheet(view, 'disposal-proof')).toBeUndefined()
  })

  it('puts each document in the row of its author, and its number where it is approved', () => {
    const groups = actorGroups(smallProjectMap, projectView(smallProjectMap, {}))
    expect(groups.map(({ group }) => group.id)).toEqual(['owner', 'lead'])
    const [client, lead] = groups.flatMap(({ rows }) => rows)
    expect(client?.cells.map((cell) => ids(cell.writes))).toEqual([['need-statement'], []])
    expect(client?.cells.map((cell) => ids(cell.approves))).toEqual([[], ['test-report']])
    expect(lead?.cells.map((cell) => ids(cell.writes))).toEqual([[], ['test-report']])
  })

  it('shows as a helper only an actor with few documents of their own', () => {
    const [need, proof, report] = smallProjectMap.documents
    if (!need || !proof || !report) throw new Error('three documents expected')
    const helped = { ...need, contributors: ['lead'] }
    const helps = (documents: typeof smallProjectMap.documents) => {
      const map = { ...smallProjectMap, documents }
      const groups = actorGroups(map, projectView(map, {}))
      return ids(groups[1]?.rows[0]?.cells[0]?.helps ?? [])
    }
    expect(helps([helped, proof, report])).toEqual(['need-statement'])
    const others = ['a', 'b', 'c'].map((id) => ({ ...report, id }))
    expect(helps([helped, ...others])).toEqual([])
  })

  it('leaves out the teams and the actors with nothing shown', () => {
    const view = projectView(smallProjectMap, { words: 'expression' })
    expect(actorGroups(smallProjectMap, view).map(({ group }) => group.id)).toEqual(['owner'])
  })
})
