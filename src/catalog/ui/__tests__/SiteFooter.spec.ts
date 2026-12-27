import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import { PAGES_UNDER_THE_PLAN } from '../../../navigation/domain/menuSections.ts'
import SiteFooter from '../SiteFooter.vue'
import { contentRepositoryKey } from '../contentRepository.ts'

const course = (id: string) => ({ id, title: id }) as never

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: 'Timmy Weatherhead',
  licence: 'CC BY-SA 4.0',
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [
        { id: 'uml', name: 'UML', description: null, courses: [course('a'), course('b')] },
        { id: 'python', name: 'Python', description: null, courses: [course('c')] },
      ],
    },
  ],
}

async function mountFooter(loaded: Partial<CatalogDocument> | Promise<CatalogDocument>) {
  const repository: ContentRepository = {
    loadCatalog: () =>
      loaded instanceof Promise ? loaded : Promise.resolve({ ...catalog, ...loaded }),
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)*', component: { template: '<p/>' } }],
  })
  const footer = mount(SiteFooter, {
    global: { plugins: [router], provide: { [contentRepositoryKey as symbol]: repository } },
  })
  await flushPromises()
  return footer
}

const links = (footer: Awaited<ReturnType<typeof mountFooter>>) =>
  footer.findAll('a').map((link) => [link.text(), link.attributes('href')])

describe('SiteFooter', () => {
  it('lists the subjects with their number of courses, every page of the site and the sources', async () => {
    const footer = await mountFooter({})
    expect(footer.findAll('h2').map((title) => title.text())).toEqual([
      'Matières',
      'Parcourir',
      'Sources',
    ])
    expect(links(footer)).toEqual([
      ['Informatique', '/matiere/informatique'],
      ['Cours', '/'],
      ["S'entraîner", '/s-entrainer'],
      ['Réviser', '/reviser'],
      ['Chercher', '/recherche'],
      ...PAGES_UNDER_THE_PLAN.map((page) => [page.label, page.route]),
      ['Tips', '/#tips'],
      ['Accueil de Timmy', '/'],
      ['Les cours sur GitHub', 'https://github.com/TimmyWeatherhead/Cours'],
      ['Le code du site', 'https://github.com/TimmyWeatherhead/site-cours'],
      ['Licence CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr'],
      ['mes données', '/reviser#mes-donnees'],
      ['Mentions légales', '/mentions-legales'],
    ])
    expect(footer.find('.count').text()).toBe('3 cours')
  })

  it('credits the author, then the licence and the year of the publication', async () => {
    const footer = await mountFooter({})
    expect(footer.find('.credits').text()).toBe('Cours écrits par Timmy Weatherhead')
    expect(footer.find('.first').text()).toBe('Timmy')
    expect(footer.find('.last').text()).toBe('Weatherhead')
    expect(footer.find('.licence').text()).toBe('Mentions légales · CC BY-SA 4.0 · 2026')
  })

  it('names only the licence when no author is given', async () => {
    const footer = await mountFooter({ author: null })
    expect(footer.find('.credits').text()).toBe('Cours sous licence CC BY-SA 4.0')
  })

  it('gives no licence link for a licence it does not know', async () => {
    const footer = await mountFooter({ licence: 'Tous droits réservés' })
    expect(footer.text()).not.toContain('Licence Tous droits réservés')
    expect(footer.find('.licence').text()).toBe('Mentions légales · Tous droits réservés · 2026')
  })

  it('leaves out the credits without author nor licence, even from a catalog written before them', async () => {
    const { author: _author, licence: _licence, ...older } = catalog
    const footer = await mountFooter(Promise.resolve(older as CatalogDocument))
    expect(footer.find('.credits').exists()).toBe(false)
    expect(footer.find('.licence').text()).toBe('Mentions légales')
    expect(footer.find('.footer-map').exists()).toBe(true)
  })

  it('still offers the pages and the sources when the catalog cannot be loaded', async () => {
    const footer = await mountFooter(Promise.reject(new Error('offline')))
    expect(footer.findAll('h2').map((title) => title.text())).toEqual(['Parcourir', 'Sources'])
    expect(footer.find('.licence').text()).toBe('Mentions légales')
  })

  it('says who made the site, even without the catalog', async () => {
    const footer = await mountFooter(Promise.reject(new Error('offline')))
    expect(footer.find('.maker-credit').text()).toBe('Réalisé par Marklhor')
  })
})
