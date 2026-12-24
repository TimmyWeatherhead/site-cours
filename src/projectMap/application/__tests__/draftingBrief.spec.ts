import { describe, expect, it } from 'vitest'
import { draftingBrief } from '../draftingBrief.ts'
import { documentSheet, projectView } from '../projectView.ts'
import { smallProjectMap } from './smallProjectMap.ts'

const COURSE = 'conception/besoin/bete-a-cornes'
function briefOf(id: string, type?: string) {
  const view = projectView(smallProjectMap, type ? { type } : {})
  const sheet = documentSheet(view, id)
  if (!sheet) throw new Error(`${id} is not on the map`)
  return draftingBrief(smallProjectMap, view, sheet, new Map([[COURSE, 'La bête à cornes']]))
}

describe('drafting brief', () => {
  it('gives the document, its people, its method and its rules', () => {
    const brief = briefOf('need-statement')
    expect(brief).toContain('Document : Expression du besoin')
    expect(brief).toContain('Rédige : Client. Contribue : personne. Valide : Client.')
    expect(brief).toContain('- aucun, ce document ouvre le projet')
    expect(brief).toContain('- « La bête à cornes ». Poser le besoin.')
    expect(brief).toContain('Il est une preuve du jalon « Accord d’étude »')
    expect(brief).toContain('À CONFIRMER')
  })

  it('names only the documents of this project, and what to watch for', () => {
    expect(briefOf('test-report')).not.toContain('Preuves d’élimination')
    const brief = briefOf('disposal-proof', 'scrap')
    expect(brief).toContain('À surveiller : Attends les bordereaux.')
    expect(brief).toContain('Compare-le aux documents d’entrée')
    expect(brief).not.toContain('Méthode à suivre')
  })
})
