import { describe, expect, it } from 'vitest'
import type { OfficialSource } from '../../../../sources/domain/officialSources.ts'
import { createMarkdownItRenderer } from '../markdownItRenderer.ts'

const CYCLE_4: OfficialSource = {
  id: 'cycle4-2026',
  citation: 'Programme de mathématiques du cycle 4, classe de 3e (BO n° 10 du 5 mars 2026)',
  url: 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A',
  status: 'en vigueur',
}
const LINE = `> **Programme officiel** · ${CYCLE_4.citation} · proportionnalité et fonctions`

const render = (body: string, officialSources: readonly OfficialSource[] = [CYCLE_4]) =>
  createMarkdownItRenderer().render(body, 1, { officialSources })

describe('official sources in the « Programme officiel » line', () => {
  it('puts a link icon to the official text right after its citation', () => {
    const { html, warnings } = render(LINE)
    expect(warnings).toEqual([])
    const link =
      `<a class="official-source-link" href="${CYCLE_4.url}" target="_blank" ` +
      `rel="noopener noreferrer" ` +
      `aria-label="Ouvrir le texte officiel : ${CYCLE_4.citation} (nouvel onglet)" ` +
      `title="Ouvrir le texte officiel (nouvel onglet)">`
    expect(html).toContain(`${CYCLE_4.citation}${link}<svg`)
    expect(html).toContain('</svg></a> · proportionnalité et fonctions')
  })

  it('links each cited text of the line', () => {
    const other: OfficialSource = {
      id: 'but',
      citation: 'Programme national du BUT (BO spécial n° 4 du 26 mai 2022)',
      url: 'https://www.enseignementsup-recherche.gouv.fr/fr/bo/22/Special4/ESRS2211617A.htm',
      status: 'en vigueur',
    }
    const { html } = render(`${LINE} ; ${other.citation}`, [CYCLE_4, other])
    expect(html.match(/class="official-source-link"/g)).toHaveLength(2)
    expect(html).toContain(`href="${other.url}"`)
  })

  it('warns about a « Programme officiel » line that cites no known text', () => {
    const { html, warnings } = render('> **Programme officiel** · Un texte inconnu · notions', [])
    expect(html).not.toContain('official-source-link')
    expect(warnings).toEqual([
      { code: 'unlinked-official-source', line: 1, detail: 'Un texte inconnu · notions' },
    ])
  })

  it('leaves alone a citation outside the « Programme officiel » line', () => {
    const { html, warnings } = render(`Le ${CYCLE_4.citation} en parle.\n\n> ${CYCLE_4.citation}`)
    expect(html).not.toContain('official-source-link')
    expect(warnings).toEqual([])
  })

  it('links nothing without the registry', () => {
    const { html } = createMarkdownItRenderer().render(LINE)
    expect(html).not.toContain('official-source-link')
  })
})
