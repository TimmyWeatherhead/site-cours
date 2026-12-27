import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import type { ContentRepository } from '../../../catalog/application/ports/contentRepository.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import { PROGRESS_STORAGE_KEY, type ProgressStorage } from '../../progress/readingProgress.ts'
import { useProgressStorage } from '../../progress/useReadingProgress.ts'
import ReviewPage from '../ReviewPage.vue'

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
            course('informatique/python/tests', 'Tests'),
          ],
        },
      ],
    },
  ],
}

function storageWith(courses: Record<string, unknown>): ProgressStorage & {
  data: Record<string, string>
} {
  const data: Record<string, string> = {
    [PROGRESS_STORAGE_KEY]: JSON.stringify({ version: 1, courses }),
  }
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  }
}

function mountPage() {
  const repository: ContentRepository = {
    loadCatalog: () => Promise.resolve(catalog),
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  return mount(ReviewPage, {
    global: {
      stubs: { RouterLink: RouterLinkStub },
      provide: { [contentRepositoryKey as symbol]: repository },
    },
  })
}

describe('ReviewPage', () => {
  afterEach(() => useProgressStorage(null))

  it('invites to open a course while nothing is read', async () => {
    useProgressStorage(storageWith({}))
    const page = mountPage()
    await flushPromises()
    expect(page.find('h1').text()).toBe('Réviser')
    expect(page.text()).toContain("Ouvre un cours : ta progression s'affichera ici")
    expect(page.text()).toContain('0 / 3 cours lus')
    expect(page.find('.resume-card').exists()).toBe(false)
  })

  it('shows the course to take up, the progress of each subject, the courses started and read', async () => {
    useProgressStorage(
      storageWith({
        'informatique/python/poo': {
          percent: 38,
          section: { anchor: 'methodes', title: '3.2 Méthodes' },
          read: false,
          visitedAt: '2026-12-04T09:00:00.000Z',
        },
        'informatique/python/heritage': {
          percent: 100,
          section: null,
          read: true,
          visitedAt: '2026-12-03T09:00:00.000Z',
        },
        'ailleurs/retire': { percent: 10, section: null, read: false, visitedAt: '2026-12-05' },
      }),
    )
    const page = mountPage()
    await flushPromises()

    const resume = page.find('.resume-card')
    expect(resume.text()).toContain('Programmation objet')
    expect(resume.text()).toContain('3.2 Méthodes, lu à 38 %')
    expect(resume.findComponent(RouterLinkStub).props('to')).toBe(
      '/cours/informatique/python/poo#methodes',
    )
    expect(page.text()).toContain('1 / 3 cours lus')
    const kept = page.find('#mes-donnees').text()
    expect(kept).toContain('sur cet appareil, dans ce navigateur')
    expect(kept).toMatch(/Progression\s*3 cours ouverts/)
    const titles = page.findAll('h2').map((title) => title.text())
    expect(titles).toEqual(expect.arrayContaining(['Progression', 'En cours', 'Lus']))
    const links = page.findAllComponents(RouterLinkStub).map((link) => link.text())
    expect(links).toEqual(expect.arrayContaining(['◐Programmation objet', '✓Héritage']))
    expect(page.text()).not.toContain('retire')
  })

  it('forgets the progress after a second confirmation', async () => {
    const storage = storageWith({
      'informatique/python/poo': { percent: 38, section: null, read: false, visitedAt: 'x' },
    })
    useProgressStorage(storage)
    const page = mountPage()
    await flushPromises()

    await page.find('.forget button').trigger('click')
    expect(page.find('[role="status"]').text()).toBe('Tout effacer ?')
    await page.findAll('.forget button')[1]!.trigger('click') // « Annuler »
    expect(page.findAll('.forget button')).toHaveLength(1)
    expect(storage.data).not.toEqual({})
    await page.find('.forget button').trigger('click')
    await page.find('.forget button.danger').trigger('click')
    expect(storage.data).toEqual({})
    expect(page.text()).toContain("Ouvre un cours : ta progression s'affichera ici")
  })
})
