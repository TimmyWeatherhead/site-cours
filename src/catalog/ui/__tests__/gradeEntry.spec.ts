import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument, CourseSummaryDocument } from '../../application/contentDocuments.ts'
import type { SearchFilters } from '../../application/searchCourses.ts'
import SearchPage from '../SearchPage.vue'
import { contentRepositoryKey } from '../contentRepository.ts'
import { courseSearchKey } from '../courseSearch.ts'
import { searchFromAddress } from '../searchAddress.ts'
import { useVisitorGrade } from '../visitorGrade.ts'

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
  const gradeSelect = () => page.find<HTMLSelectElement>('#search-grade')
  return { page, router, asked, gradeSelect }
}

beforeEach(() => useVisitorGrade().choose(null))
afterEach(() => useVisitorGrade().choose(null))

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
