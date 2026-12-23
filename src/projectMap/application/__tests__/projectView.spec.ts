import { describe, expect, it } from 'vitest'
import { actorRows, documentSheet, projectView, type DocumentLine } from '../projectView.ts'
import { smallProjectMap } from './smallProjectMap.ts'

const ids = (lines: readonly DocumentLine[]) => lines.map((line) => line.document.id)

describe('project view', () => {
  it('shows the general map without a type, numbered in order', () => {
    const view = projectView(smallProjectMap, {})
    expect(ids(view.lines)).toEqual(['need-statement', 'test-report'])
    expect(view.lines.map((line) => line.number)).toEqual([1, 2])
    expect(view.lines.map((line) => line.decisive)).toEqual([false, true])
    expect(view.type).toBeUndefined()
  })

  it('adapts the documents and the words of the phases to the kind of project', () => {
    const view = projectView(smallProjectMap, { type: 'scrap' })
    expect(ids(view.lines)).toEqual(['need-statement', 'disposal-proof'])
    expect(view.phases.map((phase) => phase.name)).toEqual(['Besoin', 'Fin des travaux'])
    expect(view.phases[1]?.gate.evidence).toEqual([])
  })

  it('filters by actor, decisive document and words, and keeps the numbers', () => {
    const shown = (choices: Parameters<typeof projectView>[1]) =>
      projectView(smallProjectMap, choices).phases.flatMap((phase) => phase.shown)
    expect(shown({ actor: 'lead' }).map((line) => line.role)).toEqual(['recipient', 'author'])
    expect(shown({ decisiveOnly: true }).map((line) => line.number)).toEqual([2])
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

  it('puts each document shown in the row of its author, and drops empty rows', () => {
    const rows = actorRows(smallProjectMap, projectView(smallProjectMap, {}))
    expect(rows.map((row) => row.actor.id)).toEqual(['client', 'lead'])
    expect(rows[1]?.cells.map((cell) => ids(cell))).toEqual([[], ['test-report']])
    const filtered = projectView(smallProjectMap, { decisiveOnly: true })
    expect(actorRows(smallProjectMap, filtered).map((row) => row.actor.id)).toEqual(['lead'])
  })
})
