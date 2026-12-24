import { describe, expect, it } from 'vitest'
import { projectView } from '../../application/projectView.ts'
import { projectMap } from '../projectMapFile.ts'

const types = projectMap.domains.flatMap((domain) => domain.types)
const documentsOf = (type: string) =>
  projectView(projectMap, { type }).lines.map((line) => line.document.id)

describe('project map file', () => {
  it('starts every kind of project with the need and its specification', () => {
    const start = [
      'need-statement',
      'functional-analysis',
      'functional-specification',
      'contract-specification',
    ]
    const late = types.filter((type) => !start.every((id) => documentsOf(type.id).includes(id)))
    expect(late).toEqual([])
  })

  it('gives every kind of project a budget', () => {
    const budgets = ['investment-file', 'expense-file']
    const without = types.filter((type) => !budgets.some((id) => documentsOf(type.id).includes(id)))
    expect(without).toEqual([])
  })

  it('leaves no phase empty', () => {
    for (const type of types) {
      for (const phase of projectView(projectMap, { type: type.id }).phases) {
        expect(phase.all.length, `${type.id}/${phase.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('names courses by their id, as the address of a course does', () => {
    for (const id of projectMap.documents.flatMap((document) => document.courses)) {
      expect(id).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/)
    }
  })
})
