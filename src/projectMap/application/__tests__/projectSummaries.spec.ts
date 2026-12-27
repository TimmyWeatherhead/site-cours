import { describe, expect, it } from 'vitest'
import { projectSummaries } from '../projectSummaries.ts'
import { smallProjectMap } from './smallProjectMap.ts'

describe('project summaries', () => {
  it('count the documents of each phase, for the general project and each kind', () => {
    const { schemaVersion, projects } = projectSummaries(smallProjectMap)
    expect(schemaVersion).toBe(1)
    expect(projects.map((project) => project.type)).toEqual([undefined, 'scrap'])
    expect(projects[0]?.phases).toEqual([
      { id: 'need', name: 'Besoin', documentCount: 1 },
      { id: 'commissioning', name: 'Mise en service', documentCount: 1 },
    ])
    expect(projects[1]?.phases.map((phase) => phase.documentCount)).toEqual([2, 0])
  })

  it('name the decisive documents and what to watch', () => {
    const [general, scrap] = projectSummaries(smallProjectMap).projects
    expect(general?.decisive).toEqual(['PV d’essais'])
    expect(general?.watch).toBeUndefined()
    expect(scrap?.decisive).toEqual(['Preuves d’élimination'])
    expect(scrap?.watch).toBe('Attends les bordereaux.')
  })
})
