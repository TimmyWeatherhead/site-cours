import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { SearchCoursesResult } from '../../application/searchCourses.ts'
import SearchPage from '../SearchPage.vue'
import { courseSearchKey, type CourseSearch } from '../courseSearch.ts'

const found = (excerpt: string, anchor: string | null): SearchCoursesResult => ({
  status: 'found',
  results: [
    {
      course: {
        id: 'informatique/python/poo',
        title: 'Programmation objet',
        summary: null,
        tags: [],
        level: null,
        series: null,
        contentPath: 'courses/informatique/python/poo.json',
      },
      subject: { id: 'informatique', name: 'Informatique' },
      chapter: { id: 'python', name: 'Python' },
      section: { anchor, heading: anchor === null ? null : 'Héritage' },
      excerpt,
    },
  ],
})

async function mountPage(path: string, search: CourseSearch) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/recherche', component: SearchPage, props: (route) => ({ query: route.query.q }) },
      { path: '/:path(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push(path)
  const asked: string[] = []
  const page = mount(SearchPage, {
    props: { query: router.currentRoute.value.query.q as string | undefined },
    global: {
      plugins: [router],
      provide: {
        [courseSearchKey as symbol]: (query: string) => {
          asked.push(query)
          return search(query)
        },
      },
    },
  })
  await flushPromises()
  return { page, router, asked }
}

describe('SearchPage', () => {
  it('searches the words of the address and lists each course found at its section', async () => {
    const { page, asked } = await mountPage('/recherche?q=heritage', () =>
      Promise.resolve(found('… une classe fille hérite …', 'heritage')),
    )

    expect(asked).toEqual(['heritage'])
    expect((page.find('input[type="search"]').element as HTMLInputElement).value).toBe('heritage')
    expect(page.find('label').text()).toBe('Rechercher dans les cours')
    const result = page.find('ol.results li')
    expect(result.find('a').text()).toBe('Programmation objet')
    expect(result.find('a').attributes('href')).toBe('/cours/informatique/python/poo#heritage')
    expect(result.text()).toContain('Informatique › Python › Héritage')
    expect(result.text()).toContain('… une classe fille hérite …')
  })

  it('links to the top of the course when the text found is before its first section', async () => {
    const { page } = await mountPage('/recherche?q=intro', () =>
      Promise.resolve(found('Introduction.', null)),
    )
    expect(page.find('ol.results a').attributes('href')).toBe('/cours/informatique/python/poo')
    expect(page.find('ol.results li').text()).toContain('Informatique › Python')
  })

  it('puts the words searched in the address', async () => {
    const { page, router } = await mountPage('/recherche', () =>
      Promise.resolve({ status: 'found', results: [] }),
    )
    await page.find('input[type="search"]').setValue('design patterns')
    await page.find('form').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=design+patterns')
  })

  it('says when no course matches', async () => {
    const { page } = await mountPage('/recherche?q=xyz', () =>
      Promise.resolve({ status: 'found', results: [] }),
    )
    expect(page.find('[role="status"]').text()).toBe('Aucun cours ne correspond à « xyz ».')
  })

  it('shows neither results nor message before any search', async () => {
    const { page, asked } = await mountPage('/recherche', () =>
      Promise.resolve({ status: 'found', results: [] }),
    )
    expect(asked).toEqual([])
    expect(page.find('ol.results').exists()).toBe(false)
    expect(page.find('[role="status"]').exists()).toBe(false)
  })

  it('says when the search cannot be loaded', async () => {
    const { page } = await mountPage('/recherche?q=a', () => Promise.reject(new Error('réseau')))
    expect(page.find('[role="alert"]').text()).toBe(
      "La recherche n'a pas pu être chargée. Vérifie ta connexion puis recharge la page.",
    )
  })
})
