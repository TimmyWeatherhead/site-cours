import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import CatalogSidebar from '../CatalogSidebar.vue'
import { contentRepositoryKey } from '../contentRepository.ts'
import { PROGRESS_STORAGE_KEY } from '../../../app/progress/readingProgress.ts'
import { useProgressStorage } from '../../../app/progress/useReadingProgress.ts'
import type { MenuFoldingStore } from '../../../navigation/application/menuFoldingStore.ts'
import type { MenuBranch } from '../../../navigation/domain/menuFolding.ts'
import { useMenuFoldingStore } from '../../../navigation/ui/useMenuFolding.ts'
import type { ReadingGuideDocument } from '../../../reading/application/readingGuide.ts'
import { readingGuideSourceKey } from '../../../reading/ui/readingGuideSource.ts'

/** The last branch unfolded, kept in memory as the browser would between two visits. */
let savedBranch: MenuBranch = []
const memoryFolding: MenuFoldingStore = {
  loadLastUnfolded: () => savedBranch,
  saveLastUnfolded: (branch) => (savedBranch = branch),
}
beforeEach(() => {
  savedBranch = []
  useMenuFoldingStore(memoryFolding)
})
afterEach(() => useMenuFoldingStore(null))

const guideCourse = (gradeRank: number | null) => ({
  title: '',
  gradeRank,
  prerequisites: [],
  words: 0,
  minutes: 1,
})
const readingGuide = {
  schemaVersion: 1,
  grades: [
    { id: 'premiere', name: 'Première', rank: 0 },
    { id: 'bac-1', name: 'BAC+1', rank: 1 },
    { id: 'bac-5', name: 'BAC+5', rank: 2 },
  ],
  reading: {},
  courses: {
    'informatique/python/poo': guideCourse(1),
    'informatique/python/heritage': guideCourse(1),
    'informatique/uml/uml2': guideCourse(0),
  },
  glossary: [],
} as unknown as ReadingGuideDocument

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
  guide?: ReadingGuideDocument,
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
    global: {
      plugins: [router],
      provide: {
        [contentRepositoryKey as symbol]: repository,
        ...(guide
          ? {
              [readingGuideSourceKey as symbol]: { loadReadingGuide: () => Promise.resolve(guide) },
            }
          : {}),
      },
    },
  })
  await flushPromises()
  return sidebar
}

/** Text of a link without the reading mark shown before a course title (✓ ◐ ○). */
const title = (link: { text(): string }) => link.text().replace(/^[✓◐○]/, '')

describe('CatalogSidebar', () => {
  it('lists the subjects, their chapters and their courses, in the catalog order', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))

    const nav = sidebar.find('nav[aria-label="Catalogue"]')
    expect(nav.findAll('.subject-name').map((name) => name.text())).toEqual([
      'Informatique',
      'Mathématiques',
    ])
    expect(nav.findAll('.chapter-name').map((name) => name.text())).toEqual([
      'Python',
      'UML',
      'Analyse',
    ])
    expect(
      nav
        .findAll('.subject-name, .courses a')
        .map((link) => [title(link), link.attributes('href')]),
    ).toEqual([
      ['Informatique', '/matiere/informatique'],
      ['Programmation objet', '/cours/informatique/python/poo'],
      ['Héritage', '/cours/informatique/python/heritage'],
      ['UML 2 par la pratique', '/cours/informatique/uml/uml2'],
      ['Mathématiques', '/matiere/maths'],
      ['Dérivées', '/cours/maths/analyse/derivees'],
    ])
  })

  it('leads first to the pages of the site, the current one marked', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/parcours')
    const links = sidebar.findAll('ul[aria-label="Pages du site"] a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['~/Cours', '/'],
      ['~/Parcours', '/parcours'],
      ['~/Métiers', '/metiers'],
      ['~/Projet industriel', '/projet-industriel'],
      ['$ Recherche', '/recherche'],
      ['$ Réviser', '/reviser'],
    ])
    expect(links[1]?.attributes('aria-current')).toBe('page')
    expect(links[0]?.attributes('aria-current')).toBeUndefined()
  })

  it('leads from a subject to the list of its courses, marked while shown', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/informatique')
    const subject = sidebar.find('a.subject-name')
    expect(subject.attributes('href')).toBe('/matiere/informatique')
    expect(subject.attributes('aria-current')).toBe('page')
  })

  it('marks the course being read', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/heritage',
    )

    const current = sidebar.findAll('.courses a[aria-current="page"]')
    expect(current.map(title)).toEqual(['Héritage'])
  })

  it('shows how many courses each subject and chapter holds', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    expect(sidebar.findAll('.row .count').map((count) => count.text())).toEqual([
      '3 cours',
      '1 cours',
    ])
    expect(sidebar.findAll('.chapter .count').map((count) => count.text())).toEqual([
      '2 cours',
      '1 cours',
      '1 cours',
    ])
  })

  it('unfolds only the subject of the course being read', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/heritage',
    )
    const toggles = sidebar.findAll('button.subject-toggle')
    expect(toggles.map((toggle) => toggle.attributes('aria-expanded'))).toEqual(['true', 'false'])
    expect(toggles[0]!.attributes('aria-label')).toBe('Informatique : déplier ou replier')
    const chapters = sidebar.findAll('.subject > .chapters')
    expect(chapters.map((list) => list.attributes('hidden'))).toEqual([undefined, ''])
  })

  it('folds and unfolds a subject and a chapter at a click, one level at a time', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/maths')
    const maths = () => sidebar.findAll('button.subject-toggle')[1]!
    expect(maths().attributes('aria-expanded')).toBe('true')
    await maths().trigger('click')
    expect(maths().attributes('aria-expanded')).toBe('false')

    const informatique = sidebar.findAll('button.subject-toggle')[0]!
    await informatique.trigger('click')
    expect(informatique.attributes('aria-expanded')).toBe('true')
    // One level at a time: the chapters of the unfolded subject stay folded.
    const python = () => sidebar.findAll('button.chapter-toggle')[0]!
    expect(python().attributes('aria-expanded')).toBe('false')
    expect(sidebar.findAll('.chapter > .courses')[0]!.attributes('hidden')).toBe('')
    await python().trigger('click')
    expect(python().attributes('aria-expanded')).toBe('true')
    expect(sidebar.findAll('.chapter > .courses')[0]!.attributes('hidden')).toBeUndefined()

    // Folding the subject folds its chapter too.
    await informatique.trigger('click')
    await informatique.trigger('click')
    expect(python().attributes('aria-expanded')).toBe('false')
  })

  it('unfolds the chapter of the course being read, and no other', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/uml/uml2',
    )
    expect(
      sidebar.findAll('button.chapter-toggle').map((toggle) => toggle.attributes('aria-expanded')),
    ).toEqual(['false', 'true', 'false'])
  })

  it('unfolds again the last branch the visitor unfolded, at the next visit', async () => {
    const first = await mountSidebar(() => Promise.resolve(catalog), '/')
    await first.findAll('button.subject-toggle')[1]!.trigger('click')
    await first.findAll('button.chapter-toggle')[2]!.trigger('click')
    first.unmount()

    const next = await mountSidebar(() => Promise.resolve(catalog), '/cours/informatique/uml/uml2')
    expect(
      next.findAll('button.subject-toggle').map((toggle) => toggle.attributes('aria-expanded')),
    ).toEqual(['true', 'true'])
    expect(
      next.findAll('button.chapter-toggle').map((toggle) => toggle.attributes('aria-expanded')),
    ).toEqual(['false', 'true', 'true'])
  })

  it('unfolds the only subject when nothing is being read', async () => {
    const single = { ...catalog, subjects: [catalog.subjects[0]!] }
    const sidebar = await mountSidebar(() => Promise.resolve(single))
    expect(sidebar.find('button.subject-toggle').attributes('aria-expanded')).toBe('true')
  })

  it('filters the courses as the visitor types, unfolding what matches', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/maths/analyse/derivees',
    )
    const filter = sidebar.find('input[type="search"]')
    expect(filter.attributes('aria-label')).toBe('Filtrer les cours')

    await filter.setValue('uml')
    expect(sidebar.findAll('.courses a').map(title)).toEqual(['UML 2 par la pratique'])
    expect(sidebar.find('button.subject-toggle').attributes('aria-expanded')).toBe('true')
    expect(sidebar.find('.row .count').text()).toBe('1 cours')

    await filter.setValue('chimie')
    expect(sidebar.find('.no-match').text()).toBe('Aucun cours ne correspond à « chimie ».')

    await filter.setValue('')
    expect(sidebar.findAll('.courses a')).toHaveLength(4)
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
    expect(sidebar.findAll('.courses a')).toHaveLength(4)
  })

  it('asks to reload when the site was updated', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve({ ...catalog, schemaVersion: 2 }))
    expect(sidebar.find('[role="alert"]').text()).toBe(
      'Le site a été mis à jour : recharge la page.',
    )
  })

  it('ends with what is about the site', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    const links = sidebar.findAll('ul[aria-label="À propos"] a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['~/Mentions légales', '/mentions-legales'],
    ])
    const headings = sidebar.findAll('.section-heading').map((heading) => heading.text())
    expect(headings).toEqual(['# site', '# matières', '# à propos'])
  })

  it('opens each subject on « Tous les cours », folded, sorted by school year', async () => {
    const sidebar = await mountSidebar(
      () => Promise.resolve(catalog),
      '/cours/informatique/python/heritage',
      readingGuide,
    )
    const all = sidebar.find('.all-courses')
    const toggle = all.find('button.all-courses-toggle')
    expect(toggle.text()).toContain('Tous les cours')
    expect(toggle.find('.count').text()).toBe('3 cours')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(all.find('.grades').attributes('hidden')).toBeDefined()

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(all.find('.grades').attributes('hidden')).toBeUndefined()
    // The school years with a course, earliest first, each folded.
    const grades = all.findAll('button.grade-toggle')
    expect(grades.map((grade) => grade.find('.grade-name').text())).toEqual(['Première', 'BAC+1'])
    expect(grades.map((grade) => grade.find('.count').text())).toEqual(['1 cours', '2 cours'])
    expect(grades.map((grade) => grade.attributes('aria-expanded'))).toEqual(['false', 'false'])

    await grades[1]!.trigger('click')
    const lists = all.findAll('.all-courses-list')
    expect(lists.map((list) => list.attributes('hidden'))).toEqual(['', undefined])
    expect(lists[1]!.findAll('a').map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['Programmation objet, Python', '/cours/informatique/python/poo'],
      ['Héritage, Python', '/cours/informatique/python/heritage'],
    ])
  })

  it('gathers the courses under « Autres cours » when their school year is not known', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/matiere/informatique')
    await sidebar.find('button.all-courses-toggle').trigger('click')
    expect(sidebar.find('.all-courses .grade-name').text()).toBe('Autres cours')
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
    // Tip sheets are not courses: « Tous les cours » leaves them out.
    const mathsAll = sidebar.findAll('.all-courses')[1]
    expect(mathsAll?.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/cours/maths/analyse/derivees',
    ])
  })

  it('unfolds the tip sheets when one is being read', async () => {
    const withTips: CatalogDocument = {
      ...catalog,
      subjects: [
        {
          id: 'maths',
          name: 'Mathématiques',
          description: null,
          chapters: [
            {
              id: 'tips',
              name: 'Tips',
              description: null,
              courses: [course('maths/tips/3eme', 'Tips 3ème')],
            },
          ],
        },
      ],
    }
    const sidebar = await mountSidebar(() => Promise.resolve(withTips), '/cours/maths/tips/3eme')
    expect(sidebar.find('section[aria-label="Tips"] button').attributes('aria-expanded')).toBe(
      'true',
    )
  })

  it('leaves out the tip sheets when there are none', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))
    expect(sidebar.find('section[aria-label="Tips"]').exists()).toBe(false)
  })

  it('writes the chapters in the code font and shows the open course as a pill', () => {
    const style = readFileSync('src/catalog/ui/CatalogSidebar.vue', 'utf8')
    expect(style).toMatch(/\.chapter-name[^{]*\{[^}]*font-family:\s*var\(--font-code\)/)
    expect(style).toMatch(
      /a\[aria-current='page'\]\s*\{[^}]*background:\s*color-mix\([^)]*var\(--color-accent\)/,
    )
  })
})

describe('CatalogSidebar reading marks', () => {
  afterEach(() => useProgressStorage(null))

  it('marks each course read, started or not opened yet, in words for screen readers', async () => {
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
    const sidebar = await mountSidebar(() => Promise.resolve(catalog), '/')
    const marks = sidebar.findAll('.courses a .reading-mark').map((mark) => mark.text())
    expect(marks.slice(0, 3)).toEqual(['✓', '◐', '○'])
    const said = sidebar.findAll('.courses a .visually-hidden').map((words) => words.text())
    expect(said.slice(0, 3)).toEqual(['(lu)', '(commencé)', ''])
  })
})
