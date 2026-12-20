import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { SearchCoursesResult, SearchFilters } from '../../application/searchCourses.ts'
import SearchPage from '../SearchPage.vue'
import { contentRepositoryKey } from '../contentRepository.ts'
import { courseSearchKey, type CourseSearch } from '../courseSearch.ts'
import { searchFromAddress } from '../searchAddress.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [
    { id: 'debutant', label: 'Débutant' },
    { id: 'avance', label: 'Avancé' },
  ],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [
        { id: 'python', name: 'Python', description: null, courses: [] },
        { id: 'uml', name: 'UML', description: null, courses: [] },
      ],
    },
    {
      id: 'physique',
      name: 'Physique',
      description: null,
      chapters: [{ id: 'mecanique', name: 'Mécanique', description: null, courses: [] }],
    },
  ],
}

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

async function mountPage(path: string, search: CourseSearch, attachTo?: HTMLElement) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/recherche',
        component: SearchPage,
        props: (route) => searchFromAddress(route.query),
      },
      { path: '/', name: 'home', component: { template: '<p />' } },
      { path: '/:path(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push(path)
  const asked: string[] = []
  const filtersAsked: SearchFilters[] = []
  const page = mount(SearchPage, {
    attachTo,
    props: searchFromAddress(router.currentRoute.value.query),
    global: {
      plugins: [router],
      provide: {
        [courseSearchKey as symbol]: (query: string, filters: SearchFilters) => {
          asked.push(query)
          filtersAsked.push(filters)
          return search(query, filters)
        },
        [contentRepositoryKey as symbol]: {
          loadCatalog: () => Promise.resolve(catalog),
          loadCourse: () => Promise.reject(new Error('not used')),
        },
      },
    },
  })
  await flushPromises()
  return { page, router, asked, filtersAsked }
}

describe('SearchPage', () => {
  it('searches the words of the address and lists each course found at its section', async () => {
    const { page, asked } = await mountPage('/recherche?q=heritage', () =>
      Promise.resolve(found('… une classe fille hérite …', 'heritage')),
    )

    expect(asked).toEqual(['heritage'])
    expect((page.find('input[type="search"]').element as HTMLInputElement).value).toBe('heritage')
    expect(page.find('label').text()).toBe('Rechercher dans les cours, par mots ou par ID')
    expect(page.find('h1').classes()).toContain('aurora-title')
    const result = page.find('ol.results li.card')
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

  it('puts the cursor in the field when the page opens before any search', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const { page } = await mountPage(
      '/recherche',
      () => Promise.resolve({ status: 'found', results: [] }),
      host,
    )
    expect(document.activeElement).toBe(page.find('input[type="search"]').element)
    page.unmount()
    host.remove()
  })

  it('leaves the cursor alone when the page opens on a search, to read the results', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const { page } = await mountPage(
      '/recherche?q=classe',
      () => Promise.resolve({ status: 'found', results: [] }),
      host,
    )
    expect(document.activeElement).not.toBe(page.find('input[type="search"]').element)
    page.unmount()
    host.remove()
  })

  it('says when the search cannot be loaded, and tries again on demand', async () => {
    let calls = 0
    const { page, asked } = await mountPage('/recherche?q=heritage', () =>
      ++calls === 1
        ? Promise.reject(new Error('réseau'))
        : Promise.resolve(found('… une classe fille hérite …', 'heritage')),
    )
    expect(page.find('[role="alert"]').text()).toBe(
      "La recherche n'a pas pu être chargée. Vérifie ta connexion puis réessaie.",
    )
    await page.find('button.retry').trigger('click')
    await flushPromises()
    expect(asked).toEqual(['heritage', 'heritage'])
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.findAll('.result-title')).toHaveLength(1)
  })

  it('offers the filters of the catalog, set from the address', async () => {
    const { page, asked, filtersAsked } = await mountPage(
      '/recherche?matiere=informatique&chapitre=informatique/uml&niveau=avance',
      () => Promise.resolve({ status: 'found', results: [] }),
    )

    expect(asked).toEqual([''])
    expect(filtersAsked).toEqual([
      { subject: 'informatique', chapter: 'informatique/uml', level: 'avance' },
    ])
    const options = (name: string) =>
      page.findAll(`select[name="${name}"] option`).map((option) => option.text())
    expect(options('matiere')).toEqual(['Toutes', 'Informatique', 'Physique'])
    // Only the chapters of the subject chosen.
    expect(options('chapitre')).toEqual(['Tous', 'Python', 'UML'])
    expect(options('niveau')).toEqual(['Tous', 'Débutant', 'Avancé'])
    const value = (name: string) =>
      (page.find(`select[name="${name}"]`).element as HTMLSelectElement).value
    expect(value('chapitre')).toBe('informatique/uml')
    expect(value('niveau')).toBe('avance')
    expect(page.find('label[for="search-subject"]').text()).toBe('Matière')
    expect(page.find('[role="status"]').text()).toBe('Aucun cours ne correspond à ces filtres.')
  })

  it('puts the filter chosen in the address at once', async () => {
    const { page, router } = await mountPage('/recherche?q=classe', () =>
      Promise.resolve({ status: 'found', results: [] }),
    )
    await page.find('select[name="niveau"]').setValue('debutant')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=classe&niveau=debutant')
  })

  it('forgets the chapter of another subject when the subject changes', async () => {
    const { page, router } = await mountPage(
      '/recherche?matiere=informatique&chapitre=informatique/uml',
      () => Promise.resolve({ status: 'found', results: [] }),
    )
    await page.find('select[name="matiere"]').setValue('physique')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/recherche?matiere=physique')
  })
})
