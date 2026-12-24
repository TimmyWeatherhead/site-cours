import { describe, expect, it } from 'vitest'
import { smallProjectMap } from '../../application/__tests__/smallProjectMap.ts'
import {
  checkedDocumentMap,
  InvalidDocumentMap,
  isNeeded,
  phaseWording,
  projectType,
  projectDomain,
  rolesOf,
  type DocumentMap,
  type ProjectDocument,
} from '../documentMap.ts'

const need = smallProjectMap.documents[0] as ProjectDocument
const phase = smallProjectMap.phases[1] as DocumentMap['phases'][number]

/** The small map with its first document changed. */
const withNeed = (change: Partial<ProjectDocument>): DocumentMap => ({
  ...smallProjectMap,
  documents: [{ ...need, ...change }, ...smallProjectMap.documents.slice(1)],
})

describe('document map', () => {
  it('needs a document without condition in every project', () => {
    expect(isNeeded(need, { traits: [] })).toBe(true)
  })

  it('needs a conditional document only with all its traits, one of its choices and its size', () => {
    const document = {
      ...need,
      when: { sizes: ['large' as const], all: ['a', 'b'], any: ['c', 'd'] },
    }
    expect(isNeeded(document, { traits: ['a', 'b', 'c'], size: 'large' })).toBe(true)
    expect(isNeeded(document, { traits: ['a', 'b', 'c'] })).toBe(true)
    expect(isNeeded(document, { traits: ['a', 'b', 'c'], size: 'small' })).toBe(false)
    expect(isNeeded(document, { traits: ['a', 'c'] })).toBe(false)
    expect(isNeeded(document, { traits: ['a', 'b'] })).toBe(false)
  })

  it('gives every role of an actor, the author first', () => {
    const document = { ...need, author: 'client', approver: 'client', recipients: ['lead'] }
    expect(rolesOf(document, 'client')).toEqual(['author', 'approver'])
    expect(rolesOf(document, 'lead')).toEqual(['recipient'])
    expect(rolesOf(document, 'supplier')).toEqual([])
  })

  it('finds a project type by its id, and nothing for an unknown one', () => {
    expect(projectType(smallProjectMap, 'scrap')?.name).toBe('Mise au rebut')
    expect(projectType(smallProjectMap, 'unknown')).toBeUndefined()
  })

  it('finds the domain of a project type', () => {
    expect(projectDomain(smallProjectMap, 'scrap')?.id).toBe('lifecycle')
    expect(projectDomain(smallProjectMap, undefined)).toBeUndefined()
  })

  it('changes the words of a phase when the project lacks the trait', () => {
    expect(phaseWording(phase, ['run']).name).toBe('Mise en service')
    expect(phaseWording(phase, []).name).toBe('Fin des travaux')
  })

  it('refuses a map that breaks a rule', () => {
    expect(checkedDocumentMap(smallProjectMap)).toBe(smallProjectMap)
    const broken: DocumentMap[] = [
      withNeed({ author: 'nobody' }),
      withNeed({ phase: 'nowhere' }),
      withNeed({ inputs: ['test-report'] }),
      withNeed({ when: { all: ['unknown'] } }),
      withNeed({ id: 'test-report' }),
      { ...smallProjectMap, courses: [] },
      { ...smallProjectMap, mainThread: ['unknown'] },
      { ...smallProjectMap, mainThread: ['test-report', 'need-statement'] },
      {
        ...smallProjectMap,
        general: { ...smallProjectMap.general, decisive: ['disposal-proof'] },
      },
    ]
    for (const map of broken) expect(() => checkedDocumentMap(map)).toThrow(InvalidDocumentMap)
  })

  it('refuses a decision that waits for a document written later', () => {
    const [first, ...others] = smallProjectMap.phases as [DocumentMap['phases'][number]]
    const gate = { ...first.gate, evidence: ['test-report'] }
    expect(() =>
      checkedDocumentMap({ ...smallProjectMap, phases: [{ ...first, gate }, ...others] }),
    ).toThrow(InvalidDocumentMap)
  })
})
