import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { MenuPlaceStore } from '../../../navigation/application/menuPlaceStore.ts'
import { MENU_TOP, type MenuPlace } from '../../../navigation/domain/menuPlace.ts'
import { useMenuPlaceStore } from '../../../navigation/ui/useMenuPlace.ts'
import { SITE_LINKS } from '../../../navigation/domain/menuSections.ts'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import CatalogSidebar from '../CatalogSidebar.vue'
import { contentRepositoryKey } from '../contentRepository.ts'
import { PROGRESS_STORAGE_KEY } from '../../../app/progress/readingProgress.ts'
import { useProgressStorage } from '../../../app/progress/useReadingProgress.ts'

/** The last place chosen, kept in memory as the browser would between two visits. */
let savedPlace: MenuPlace = MENU_TOP
const memoryPlace: MenuPlaceStore = {
  loadPlace: () => savedPlace,
  savePlace: (place) => (savedPlace = place),
}
beforeEach(() => {
  savedPlace = MENU_TOP
  useMenuPlaceStore(memoryPlace)
})
afterEach(() => useMenuPlaceStore(null))

const course = (id: string, title: string) => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [
        {
          id: 'python',
          name: 'Python',
          description: null,
          courses: [
            course('informatique/python/poo', 'Programmation objet'),
            course('informatique/python/heritage', 'Héritage'),
          ],
        },
        {
          id: 'uml',
          name: 'UML',
          description: null,
          courses: [course('informatique/uml/uml2', 'UML 2 par la pratique')],
        },
      ],
    },
    {
      id: 'maths',
      name: 'Mathématiques',
      description: null,
      chapters: [
        {
          id: 'analyse',
          name: 'Analyse',
          description: null,
          courses: [course('maths/analyse/derivees', 'Dérivées')],
        },
      ],
    },
  ],
}

async function mountSidebar(
  loadCatalog: ContentRepository['loadCatalog'],
  path = '/',
  dueCount = 0,
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)', component: { template: '<p />' } }],
  })
  await router.push(path)
  const repository: ContentRepository = {
    loadCatalog,
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const sidebar = mount(CatalogSidebar, {
    attachTo: document.body,
    props: { dueCount },
    global: {
      plugins: [router],
      provide: { [contentRepositoryKey as symbol]: repository },
    },
  })
  await flushPromises()
  return sidebar
}

const texts = (found: { text(): string }[]) => found.map((item) => item.text())
/** Text of a link without the reading mark shown before a course title (✓ ◐ ○). */
const title = (link: { text(): string }) => link.text().replace(/^[✓◐○]/, '')

/** The entries of the level shown (subjects or chapters), without their number of courses. */
const names = (sidebar: Awaited<ReturnType<typeof mountSidebar>>) =>
  texts(sidebar.findAll('.entries .entry-name'))

describe('CatalogSidebar', () => {
  it('leads first to the pages of the site, the current one marked', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/parcours')
    const links = sidebar.findAll('ul[aria-label="Pages du site"] a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual(
      SITE_LINKS.map((link) => [`~/${link.label}`, link.route]),
    )
    expect(links[1]?.attributes('aria-current')).toBe('page')
    expect(links[0]?.attributes('aria-current')).toBeUndefined()
  })

  it("leads to « S'entraîner » and « Réviser », with the exercises to do today", async () => {
    const practice = (sidebar: Awaited<ReturnType<typeof mountSidebar>>) =>
      sidebar.findAll('.practice a')
    const waiting = await mountSidebar(() => Promise.resolve(catalog), '/reviser', 2)
    expect(practice(waiting).map((link) => link.attributes('href'))).toEqual([
      '/s-entrainer',
      '/reviser',
    ])
    expect(practice(waiting)[0]!.text()).toBe("S'entraîner")
    expect(practice(waiting)[1]!.attributes('aria-current')).toBe('page')
    expect(practice(waiting)[1]!.text()).toMatch(/^Réviser2\s*exercices à refaire aujourd'hui$/)
    const upToDate = await mountSidebar(() => Promise.resolve(catalog))
    expect(practice(upToDate)[1]!.text()).toBe('Réviser')
    await upToDate.find('.filter').setValue('python')
    expect(practice(upToDate)).toHaveLength(0)
  })

  it('shows only the subjects at first, with their number of courses', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    expect(names(sidebar)).toEqual(['Informatique', 'Mathématiques'])
    expect(texts(sidebar.findAll('.entries .count'))).toEqual(['3 cours', '1 cours'])
    expect(sidebar.find('.courses').exists()).toBe(false)
  })

  it('goes down one level at a time: subject, chapter, courses', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    await sidebar.findAll('.subjects .entry')[0]!.trigger('click')
    expect(names(sidebar)).toEqual(['Python', 'UML'])
    expect(sidebar.find('.subject-title').attributes('href')).toBe('/matiere/informatique')
    expect(sidebar.find('.courses').exists()).toBe(false)

    await sidebar.findAll('.chapters .entry')[0]!.trigger('click')
    expect(names(sidebar)).toEqual([])
    expect(sidebar.find('.chapter-choice').text()).toBe('Python')
    expect(
      sidebar.findAll('.courses a').map((link) => [title(link), link.attributes('href')]),
    ).toEqual([
      ['Programmation objet', '/cours/informatique/python/poo'],
      ['Héritage', '/cours/informatique/python/heritage'],
    ])
  })

  it('goes back to the subjects, the focus on the one it leaves', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/maths')
    expect(sidebar.find('.back').text()).toBe('‹ Toutes les matières')
    await sidebar.find('.back').trigger('click')
    await flushPromises()
    expect(names(sidebar)).toEqual(['Informatique', 'Mathématiques'])
    expect(document.activeElement?.textContent).toContain('Mathématiques')
    sidebar.unmount()
  })

  it('opens on the chapter of the course being read, this course marked', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/heritage',
    )
    expect(sidebar.find('.subject-title').text()).toBe('Informatique')
    expect(sidebar.find('.chapter-choice').text()).toBe('Python')
    const current = sidebar.findAll('.courses a[aria-current="page"]')
    expect(current.map(title)).toEqual(['Héritage'])
  })

  it('opens on the chapters of a subject on its page, its name marked', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/informatique')
    expect(names(sidebar)).toEqual(['Python', 'UML'])
    expect(sidebar.find('.subject-title').attributes('aria-current')).toBe('page')
  })

  it('lists the other chapters under the name of the current one', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/poo',
    )
    const choice = sidebar.find('.chapter-choice')
    expect(choice.attributes('aria-expanded')).toBe('false')
    await choice.trigger('click')
    expect(choice.attributes('aria-expanded')).toBe('true')
    expect(names(sidebar)).toEqual(['Python', 'UML'])
    expect(sidebar.find('.entry[aria-current="true"] .entry-name').text()).toBe('Python')

    await sidebar.findAll('.chapters .entry')[1]!.trigger('click')
    expect(sidebar.find('.chapter-choice').text()).toBe('UML')
    expect(sidebar.findAll('.courses a').map(title)).toEqual(['UML 2 par la pratique'])
  })

  it('leads to the next chapter, none after the last', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/poo',
    )
    expect(sidebar.find('.next-chapter').text()).toBe('Chapitre suivant : UML')
    await sidebar.find('.next-chapter').trigger('click')
    expect(sidebar.find('.chapter-choice').text()).toBe('UML')
    expect(sidebar.find('.next-chapter').exists()).toBe(false)
  })

  it('opens again on the last place chosen, unless a course is being read', async () => {
    const first = await mountSidebar(() => Promise.resolve(catalog))
    await first.findAll('.subjects .entry')[1]!.trigger('click')
    first.unmount()

    const home = await mountSidebar(() => Promise.resolve(catalog))
    expect(names(home)).toEqual(['Analyse'])
    const reading = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/uml/uml2',
    )
    expect(reading.find('.chapter-choice').text()).toBe('UML')
  })

  it('shows a title up to its « : », the whole one in the tooltip and for screen readers', async () => {
    const long = 'Héritage : réutiliser une classe'
    const [informatique] = catalog.subjects
    const [python] = informatique!.chapters
    const sidebar = await mountSidebar(
      () =>
        Promise.resolve({
          ...catalog,
          subjects: [
            {
              ...informatique!,
              chapters: [{ ...python!, courses: [course('informatique/python/heritage', long)] }],
            },
          ],
        }),
      '/cours/informatique/python/heritage',
    )
    const link = sidebar.find('.courses a')
    expect(link.attributes('title')).toBe(long)
    expect(link.find('.course-title').element.firstChild?.textContent).toBe('Héritage')
    expect(link.find('.visually-hidden').text()).toContain(': réutiliser une classe')
  })

  it('filters the courses of every subject as the visitor types', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    const filter = sidebar.find('input[type="search"]')
    expect(filter.attributes('aria-label')).toBe('Filtrer les cours')

    await filter.setValue('uml')
    expect(texts(sidebar.findAll('.match .subject-title'))).toEqual(['Informatique'])
    expect(sidebar.findAll('.courses a').map(title)).toEqual(['UML 2 par la pratique'])

    await filter.setValue('chimie')
    expect(sidebar.find('.no-match').text()).toBe('Aucun cours ne correspond à « chimie ».')

    await filter.setValue('')
    expect(names(sidebar)).toEqual(['Informatique', 'Mathématiques'])
  })

  it('says when the catalog cannot be loaded, and tries again on demand', async () => {
    let calls = 0
    const sidebar = await mountSidebar(() =>
      ++calls === 1 ? Promise.reject(new Error('réseau')) : Promise.resolve(catalog),
    )
    expect(sidebar.find('[role="alert"]').text()).toBe("Le catalogue n'a pas pu être chargé.")
    expect(sidebar.find('svg.golden-spiral').classes()).toEqual(
      expect.arrayContaining(['kind-network', 'small']),
    )
    await sidebar.find('button.retry').trigger('click')
    await flushPromises()
    expect(sidebar.find('[role="alert"]').exists()).toBe(false)
    expect(names(sidebar)).toEqual(['Informatique', 'Mathématiques'])
  })

  it('asks to reload when the site was updated', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve({ ...catalog, schemaVersion: 2 }))
    expect(sidebar.find('[role="alert"]').text()).toBe(
      'Le site a été mis à jour : recharge la page.',
    )
  })

  it("ends with Timmy's home page and what is about the site", async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    const links = sidebar.findAll('ul[aria-label="À propos"] a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['Accueil de Timmy', '/'],
      ['Mentions légales', '/mentions-legales'],
    ])
  })

  it('shows the tip sheets of every subject together, folded until opened', async () => {
    const withTips: CatalogDocument = {
      ...catalog,
      subjects: catalog.subjects.map((subject) =>
        subject.id !== 'maths'
          ? subject
          : {
              ...subject,
              chapters: [
                ...subject.chapters,
                {
                  id: 'tips',
                  name: 'Tips',
                  description: null,
                  courses: [course('maths/tips/3eme', 'Tips 3ème')],
                },
              ],
            },
      ),
    }
    const sidebar = await mountSidebar(() => Promise.resolve(withTips))
    const tips = sidebar.find('section[aria-label="Tips"]')
    const toggle = tips.find('button')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.find('.count').text()).toBe('1 fiche')
    await toggle.trigger('click')
    expect(tips.find('.tips-subject').text()).toBe('Mathématiques')
    expect(tips.find('a').attributes('href')).toBe('/cours/maths/tips/3eme')
  })

  it('leaves out the tip sheets when there are none', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    expect(sidebar.find('section[aria-label="Tips"]').exists()).toBe(false)
  })
})

describe('CatalogSidebar reading marks', () => {
  afterEach(() => useProgressStorage(null))

  it('marks each course read or started, in words for screen readers', async () => {
    const saved = {
      version: 1,
      courses: {
        'informatique/python/poo': { percent: 100, read: true, visitedAt: '2026-12-07' },
        'informatique/python/heritage': { percent: 30, read: false, visitedAt: '2026-12-07' },
      },
    }
    useProgressStorage({
      getItem: (key) => (key === PROGRESS_STORAGE_KEY ? JSON.stringify(saved) : null),
      setItem: () => {},
      removeItem: () => {},
    })
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/informatique')
    await sidebar.findAll('.chapters .entry')[0]!.trigger('click')
    const marks = sidebar.findAll('.courses a .reading-mark').map((mark) => mark.text())
    expect(marks).toEqual(['✓', '◐'])
    const said = sidebar.findAll('.courses a .visually-hidden').map((words) => words.text())
    expect(said).toEqual(['(lu)', '(commencé)'])
  })
})
