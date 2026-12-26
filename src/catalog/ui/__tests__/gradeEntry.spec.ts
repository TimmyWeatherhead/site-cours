import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument, CourseSummaryDocument } from '../../application/contentDocuments.ts'
import type { SearchFilters } from '../../application/searchCourses.ts'
import HomePage from '../HomePage.vue'
import SearchPage from '../SearchPage.vue'
import { contentRepositoryKey } from '../contentRepository.ts'
import { courseSearchKey } from '../courseSearch.ts'
import { searchFromAddress } from '../searchAddress.ts'
import { useVisitorGrade, VISITOR_GRADE_STORAGE_KEY } from '../visitorGrade.ts'

const course = (id: string, title: string, grade: string | null): CourseSummaryDocument => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  grade,
  series: null,
  contentPath: `courses/${id}.json`,
})
const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-26T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  grades: [
    { id: 'terminale', name: 'Terminale' },
    { id: 'bac-1', name: 'BAC+1' },
  ],
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      description: null,
      chapters: [
        {
          id: 'fil-1',
          name: 'Fil 1',
          description: null,
          courses: [
            course('maths/fil-1/integrales', 'Intégrales', 'terminale'),
            course('maths/fil-1/taylor', 'Taylor', 'bac-1'),
          ],
        },
      ],
    },
  ],
}

async function open(address: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: HomePage },
      { path: '/classe/:grade', name: 'grade', component: HomePage, props: true },
      {
        path: '/recherche',
        name: 'search',
        component: SearchPage,
        props: (route) => searchFromAddress(route.query),
      },
      { path: '/:path(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push(address)
  const asked: SearchFilters[] = []
  const page = mount(
    { template: '<RouterView />' },
    {
      global: {
        plugins: [router],
        provide: {
          [courseSearchKey as symbol]: (_query: string, filters: SearchFilters) => {
            asked.push(filters)
            return Promise.resolve({ status: 'found', results: [] })
          },
          [contentRepositoryKey as symbol]: {
            loadCatalog: () => Promise.resolve(catalog),
            loadCourse: () => Promise.reject(new Error('not used')),
          },
        },
      },
    },
  )
  await flushPromises()
  const titles = () => page.findAll('.course-title').map((title) => title.text())
  const gradeSelect = () => page.find<HTMLSelectElement>('#search-grade')
  const pick = async (label: string) => {
    await page
      .findAll('.grade-choice')
      .find((choice) => choice.text().startsWith(label))
      ?.trigger('click')
    await flushPromises()
  }
  return { page, router, asked, titles, pick, gradeSelect }
}

beforeEach(() => useVisitorGrade().choose(null))
afterEach(() => useVisitorGrade().choose(null))

describe('the school year on the page of the courses', () => {
  it('shows only the courses of the year chosen, and keeps it (C1, C3)', async () => {
    const { page, router, titles, pick } = await open('/')
    expect(titles()).toEqual(['Intégrales', 'Taylor'])
    expect(page.findAll('.grade-choice').map((choice) => choice.text())).toEqual([
      'Toutes les classes 2',
      'Terminale 1',
      'BAC+1 1',
    ])
    await pick('Terminale')
    expect(titles()).toEqual(['Intégrales'])
    expect(page.find('h1').text()).toBe('Cours de Terminale')
    expect(router.currentRoute.value.path).toBe('/classe/terminale')
    expect(window.localStorage.getItem(VISITOR_GRADE_STORAGE_KEY)).toBe('terminale')

    const nextVisit = await open('/')
    expect(nextVisit.titles()).toEqual(['Intégrales'])
  })

  it('goes back to every course (C2)', async () => {
    const { page, router, titles, pick } = await open('/classe/bac-1')
    await pick('Toutes les classes')
    expect(titles()).toEqual(['Intégrales', 'Taylor'])
    expect(page.find('h1').text()).toBe('Cours')
    expect(router.currentRoute.value.path).toBe('/')
    expect(document.title).not.toContain('BAC+1')
  })

  it('shows the year of a shared link without replacing the usual one (C4)', async () => {
    useVisitorGrade().choose('terminale')
    const { titles } = await open('/classe/bac-1')
    expect(titles()).toEqual(['Taylor'])
    expect(useVisitorGrade().gradeId.value).toBe('terminale')
  })

  it('shows every course for an unknown year in the address (C4)', async () => {
    const { titles } = await open('/classe/cm2')
    expect(titles()).toEqual(['Intégrales', 'Taylor'])
  })
})

describe('the school year in the search (C5)', () => {
  it('starts a search from the year of the visitor', async () => {
    useVisitorGrade().choose('terminale')
    const { page, router, asked, gradeSelect } = await open('/recherche')
    expect(gradeSelect().element.value).toBe('terminale')
    await page.find('input[type="search"]').setValue('taylor')
    await page.find('form').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ q: 'taylor', classe: 'terminale' })
    expect(asked).toEqual([{ grade: 'terminale' }])
  })

  it('offers every year when nothing is found in one', async () => {
    useVisitorGrade().choose('terminale')
    const { page, router, gradeSelect } = await open('/recherche?q=taylor&classe=terminale')
    await page.find('.every-grade').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ q: 'taylor' })
    expect(gradeSelect().element.value).toBe('')
    expect(page.find('.every-grade').exists()).toBe(false)
  })

  it('stays on every year once asked, even with no word left', async () => {
    useVisitorGrade().choose('terminale')
    const { router, gradeSelect } = await open('/recherche?classe=terminale')
    await gradeSelect().setValue('')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
    expect(gradeSelect().element.value).toBe('')
  })

  it('follows a shared search as it is, without the year of the visitor', async () => {
    useVisitorGrade().choose('terminale')
    const { asked, gradeSelect } = await open('/recherche?q=taylor')
    expect(asked).toEqual([{}])
    expect(gradeSelect().element.value).toBe('')
  })
})
