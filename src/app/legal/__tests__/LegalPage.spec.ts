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
      'Données personnelles et cookies',
    ])
    expect(page.text()).toContain('édité par Timmy Weatherhead')
    expect(page.text()).toContain('GitHub, Inc.')
    expect(page.text()).toContain('Aucun cookie')
    const links = page.findAll('a').map((link) => link.attributes('href'))
    expect(links).toContain('https://github.com/TimmyWeatherhead/Cours/issues')
    expect(links).toContain('https://creativecommons.org/licenses/by-sa/4.0/deed.fr')
  })

  it('still reads well when the catalog cannot be loaded', async () => {
    const page = await mountPage(Promise.reject(new Error('offline')))
    expect(page.text()).toContain("édité par l'auteur des cours")
    expect(page.text()).toContain('Le code du site est sous licence MIT.')
    expect(page.text()).not.toContain('Les cours sont publiés')
  })
})
