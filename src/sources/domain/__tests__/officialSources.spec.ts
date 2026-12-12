import { describe, expect, it } from 'vitest'
import { findCitations, readOfficialSources } from '../officialSources.ts'

const REGISTRY = JSON.stringify({
  authorities: [
    { id: 'france', name: 'État français', domains: ['education.gouv.fr', 'legifrance.gouv.fr'] },
  ],
  texts: [
    {
      id: 'cycle4-2026',
      authority: 'france',
      citation: 'Programme de mathématiques du cycle 4, classe de 3e (BO n° 10 du 5 mars 2026)',
      url: 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A',
      status: 'en vigueur',
    },
    {
      id: 'terminale-2019',
      authority: 'france',
      citation: 'Programme de terminale (BO spécial n° 8 du 25 juillet 2019)',
      url: 'https://www.education.gouv.fr/bo/19/Special8/MENE1921246A.htm',
      status: 'remplacé',
    },
  ],
})

describe('readOfficialSources', () => {
  it('reads the citation, the address and the state of each text', () => {
    const { sources, warnings } = readOfficialSources(REGISTRY)
    expect(warnings).toEqual([])
    expect(sources).toEqual([
      {
        id: 'cycle4-2026',
        citation: 'Programme de mathématiques du cycle 4, classe de 3e (BO n° 10 du 5 mars 2026)',
        url: 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A',
        status: 'en vigueur',
      },
      {
        id: 'terminale-2019',
        citation: 'Programme de terminale (BO spécial n° 8 du 25 juillet 2019)',
        url: 'https://www.education.gouv.fr/bo/19/Special8/MENE1921246A.htm',
        status: 'remplacé',
      },
    ])
  })

  it('gives a warning and no source for a file that is not a registry', () => {
    expect(readOfficialSources('{ pas du json')).toEqual({
      sources: [],
      warnings: [{ code: 'invalid-official-sources', detail: 'registre illisible' }],
    })
    expect(readOfficialSources('[]').sources).toEqual([])
  })

  it('leaves out a text whose address is not https', () => {
    const registry = JSON.parse(REGISTRY) as { texts: { url: string }[] }
    registry.texts[0]!.url = 'http://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A'
    const { sources, warnings } = readOfficialSources(JSON.stringify(registry))
    expect(sources.map((source) => source.id)).toEqual(['terminale-2019'])
    expect(warnings).toEqual([{ code: 'invalid-official-source-url', detail: 'cycle4-2026' }])
  })

  it('leaves out a text whose address is not on a site of its authority', () => {
    const registry = JSON.parse(REGISTRY) as { texts: { url: string }[] }
    registry.texts[0]!.url = 'https://education.gouv.fr.example.com/bo'
    registry.texts[1]!.url = 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000038799933'
    const { sources, warnings } = readOfficialSources(JSON.stringify(registry))
    expect(sources.map((source) => source.id)).toEqual(['terminale-2019'])
    expect(warnings).toEqual([{ code: 'unofficial-source-site', detail: 'cycle4-2026' }])
  })

  it('leaves out a text without citation or of an unknown authority', () => {
    const registry = JSON.parse(REGISTRY) as { texts: { citation: string; authority: string }[] }
    registry.texts[0]!.citation = ' '
    registry.texts[1]!.authority = 'mars'
    const { sources, warnings } = readOfficialSources(JSON.stringify(registry))
    expect(sources).toEqual([])
    expect(warnings).toEqual([
      { code: 'invalid-official-source', detail: 'cycle4-2026' },
      { code: 'unofficial-source-site', detail: 'terminale-2019' },
    ])
  })
})

describe('findCitations', () => {
  const { sources } = readOfficialSources(REGISTRY)

  it('finds where each cited text ends in the line', () => {
    const text =
      ' · Programme de mathématiques du cycle 4, classe de 3e (BO n° 10 du 5 mars 2026) · fonctions'
    const [match, ...others] = findCitations(text, sources)
    expect(others).toEqual([])
    expect(match?.source.id).toBe('cycle4-2026')
    expect(text.slice(match?.start, match?.end)).toBe(sources[0]?.citation)
  })

  it('finds several texts, in the order of the line', () => {
    const text = `${sources[1]?.citation} ; ${sources[0]?.citation}`
    expect(findCitations(text, sources).map((match) => match.source.id)).toEqual([
      'terminale-2019',
      'cycle4-2026',
    ])
  })

  it('prefers the longest citation when one contains another', () => {
    const short = {
      id: 'court',
      citation: 'Programme de terminale',
      url: 'https://a.fr',
      status: '',
    }
    const text = `${sources[1]?.citation}`
    const matches = findCitations(text, [short, ...sources])
    expect(matches.map((match) => match.source.id)).toEqual(['terminale-2019'])
  })

  it('finds nothing in a line that cites no known text', () => {
    expect(findCitations('Référentiel du métier : PMBOK 7', sources)).toEqual([])
  })
})
