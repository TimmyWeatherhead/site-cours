import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CareerGuideDocument } from '../../application/careerGuide.ts'
import CareersPage from '../CareersPage.vue'
import { careerGuideSourceKey } from '../careerGuideSource.ts'

const guide: CareerGuideDocument = {
  schemaVersion: 1,
  grades: [
    { id: '3eme', name: '3ème', rank: 0 },
    { id: 'terminale', name: 'Terminale', rank: 1 },
  ],
  subjects: [{ id: 'maths', name: 'Mathématiques' }],
  sectors: [{ id: 'aero', name: 'Aéronautique', courses: [], upcoming: [] }],
  families: [
    {
      name: 'Industrie',
      subfamily: 'Production',
      functions: [
        {
          id: 'methodes',
          name: 'Méthodes',
          family: 'Industrie',
          subfamily: 'Production',
          courses: ['maths/f/integrales'],
          upcoming: ['RDM'],
        },
      ],
    },
  ],
  posts: [{ id: 'tech', name: 'Technicien', courses: [], upcoming: [] }],
  courses: {
    'maths/f/aires': {
      title: 'Aires : surfaces',
      gradeRank: 0,
      prerequisites: [],
      subject: 'maths',
    },
    'maths/f/integrales': {
      title: 'Intégrales : aire sous la courbe',
      gradeRank: 1,
      prerequisites: ['maths/f/aires'],
      subject: 'maths',
    },
  },
}

async function mountPage(load: () => Promise<CareerGuideDocument>) {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/metiers', name: 'careers', component: CareersPage },
      { path: '/', name: 'home', component: { template: '<p />' } },
      { path: '/cours/:id(.*)', component: { template: '<p />' } },
      { path: '/:other(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push('/metiers')
  const page = mount(CareersPage, {
    global: {
      plugins: [router],
      provide: { [careerGuideSourceKey as symbol]: { loadCareerGuide: load } },
    },
  })
  await flushPromises()
  return { page, router }
}

describe('CareersPage', () => {
  it('shows the roadmap of the first function and post, by school year, easiest first', async () => {
    const { page } = await mountPage(() => Promise.resolve(guide))
    expect(page.find('.job-name').text()).toBe('Méthodes · Technicien')
    expect(page.findAll('.roadmap h3').map((title) => title.text())).toEqual([
      '3ème',
      'Terminale',
      'À venir',
    ])
    const items = page.findAll('.roadmap ol li')
    expect(items.map((item) => item.find('a').text())).toEqual([
      'Aires : surfaces',
      'Intégrales : aire sous la courbe',
    ])
    expect(items[1]?.classes()).toContain('essential')
    expect(page.find('.upcoming').text()).toContain('RDM')
  })

  it('groups the functions by domain and sub-domain in the menu', async () => {
    const { page } = await mountPage(() => Promise.resolve(guide))
    expect(page.findAll('optgroup').map((group) => group.attributes('label'))).toEqual([
      'Industrie › Production',
    ])
    page.unmount()
  })

  it('names each course of the graph by the words before the colon', async () => {
    const { page } = await mountPage(() => Promise.resolve(guide))
    expect(page.findAll('.node text').map((text) => text.text())).toEqual(['Aires', 'Intégrales'])
  })

  it('writes a new choice in the address', async () => {
    const { page, router } = await mountPage(() => Promise.resolve(guide))
    await page.find('select').setValue('aero')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({
      secteur: 'aero',
      fonction: 'methodes',
      poste: 'tech',
    })
  })

  it('lists the tips and the memos of the career under its roadmap', async () => {
    const sheets = [
      { id: 'maths/tips/3eme', title: 'Tips 3ème', subject: 'maths', gradeRank: 0 },
      { id: 'maths/tips/memo-aires', title: 'Mémo aires', subject: 'maths', gradeRank: 0 },
    ]
    const { page } = await mountPage(() => Promise.resolve({ ...guide, sheets }))
    expect(page.findAll('.sheets h3').map((title) => title.text())).toEqual(['Tips', 'Fiches mémo'])
    expect(page.findAll('.sheets a').map((link) => link.attributes('href'))).toEqual([
      '/cours/maths/tips/3eme',
      '/cours/maths/tips/memo-aires',
    ])
  })

  it('shows no sheet section when the career has none', async () => {
    const { page } = await mountPage(() => Promise.resolve(guide))
    expect(page.find('.sheets').exists()).toBe(false)
  })

  it('offers to try again when the guide cannot be loaded', async () => {
    const { page } = await mountPage(() => Promise.reject(new Error('réseau')))
    expect(page.text()).toContain("Les métiers n'ont pas pu être chargés")
  })
})
