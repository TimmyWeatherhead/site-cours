import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import type { ContentRepository } from '../../../catalog/application/ports/contentRepository.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import LegalPage from '../LegalPage.vue'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: 'Cours',
  description: null,
  author: 'Timmy Weatherhead',
  licence: 'CC BY-SA 4.0',
  levels: [],
  subjects: [],
}

async function mountPage(loaded: Promise<CatalogDocument>) {
  const repository: ContentRepository = {
    loadCatalog: () => loaded,
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const page = mount(LegalPage, {
    global: { provide: { [contentRepositoryKey as symbol]: repository } },
  })
  await flushPromises()
  return page
}

describe('LegalPage', () => {
  it('names the publisher, the contact, the host, the licence and what is done with data', async () => {
    const page = await mountPage(Promise.resolve(catalog))
    expect(page.find('h1').text()).toBe('Mentions légales')
    expect(page.findAll('h2').map((title) => title.text())).toEqual([
      'Éditeur du site',
      'Hébergement',
      'Propriété intellectuelle',
      'Voix de la lecture à voix haute',
      'Données personnelles et cookies',
    ])
    expect(page.text()).toContain('édité par Timmy Weatherhead')
    expect(page.text()).toContain('GitHub, Inc.')
    expect(page.text()).toContain('Aucun cookie')
    expect(page.text()).toContain('Contact : marklhor.info@proton.me')
    const links = page.findAll('a').map((link) => link.attributes('href'))
    expect(links).toContain('mailto:marklhor.info@proton.me')
    expect(links).toContain('https://creativecommons.org/licenses/by-sa/4.0/deed.fr')
  })

  it('reserves the text and data mining of the courses and explains the limit of the copies', async () => {
    const page = await mountPage(Promise.resolve(catalog))
    const text = page.text()
    expect(text).toContain('L122-5-3')
    expect(text).toContain('fouille de textes et de données')
    expect(text).toContain('intelligences artificielles')
    expect(text).toContain('24 premiers mots')
    expect(page.findAll('a').map((link) => link.attributes('href'))).toContain(
      'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069414',
    )
  })

  it('credits each voice and each part of the speech engine with its licence', async () => {
    const page = await mountPage(Promise.resolve(catalog))
    const voices = page.find('.voice-credits').text()
    expect(voices).toContain('Multilingual LibriSpeech')
    expect(voices).toContain('CC BY 4.0')
    expect(voices).toContain('eSpeak NG')
    expect(voices).toContain('GPL-3.0-or-later')
    const links = page.findAll('.voice-credits a').map((link) => link.attributes('href'))
    expect(links).toContain('https://github.com/espeak-ng/espeak-ng')
    expect(links).toContain('https://huggingface.co/rhasspy/piper-voices')
  })

  it('credits no voice when the site is published with reading aloud off', async () => {
    window.document.documentElement.setAttribute('data-reading-aloud', 'off')
    const page = await mountPage(Promise.resolve(catalog))
    expect(page.find('.voice-credits').exists()).toBe(false)
    expect(page.text()).not.toContain('Voix de la lecture à voix haute')
    window.document.documentElement.removeAttribute('data-reading-aloud')
  })

  it('still reads well when the catalog cannot be loaded', async () => {
    const page = await mountPage(Promise.reject(new Error('offline')))
    expect(page.text()).toContain("édité par l'auteur des cours")
    expect(page.text()).toContain('Le code du site est sous licence MIT.')
    expect(page.text()).not.toContain('Les cours sont publiés')
  })
})
