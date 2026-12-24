import { HOME_TABS } from '../../../app/home/homeTabs.ts'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { useProgressStorage } from '../../../app/progress/useReadingProgress.ts'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import HomePage from '../HomePage.vue'
import { contentRepositoryKey } from '../contentRepository.ts'

const course = (id: string, title: string, summary: string | null = null) => ({
  id,
  title,
  summary,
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
      description: 'Programmation et modélisation',
      chapters: [
        {
          id: 'python',
          name: 'Python',
          description: null,
          courses: [course('informatique/python/poo', 'Programmation objet', 'Classes et objets')],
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
      id: 'mathematiques',
      name: 'Mathématiques',
      description: null,
      chapters: [
        {
          id: 'algebre',
          name: 'Algèbre',
          description: null,
          courses: [course('mathematiques/algebre/matrices', 'Matrices')],
        },
      ],
    },
  ],
}

function mountPage(
  loadCatalog: ContentRepository['loadCatalog'],
  subject?: string,
  tab?: 'courses' | 'paths',
) {
  const repository: ContentRepository = {
    loadCatalog,
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  return mount(HomePage, {
    props: { ...(subject === undefined ? {} : { subject }), ...(tab === undefined ? {} : { tab }) },
    global: {
      stubs: { RouterLink: RouterLinkStub },
      provide: { [contentRepositoryKey as symbol]: repository },
    },
  })
}

describe('HomePage', () => {
  it('shows the tabs of the home page, the current one marked', async () => {
    const page = mountPage(() => Promise.resolve(catalog))
    await flushPromises()
    const tabs = page.findAll('.home-tab')
    expect(tabs.map((tab) => tab.text())).toEqual(HOME_TABS.map((tab) => `~/${tab.label}`))
    expect(page.find('[aria-current="page"]').text()).toBe('~/Cours')
  })

  it('lists the path pages of each subject, then its courses in order, in the Parcours tab', async () => {
    const pathChapter = {
      id: 'parcours',
      name: 'Parcours',
      description: null,
      courses: [course('mathematiques/parcours/fils-rouges', 'Les fils rouges')],
    }
    const withPath: CatalogDocument = {
      ...catalog,
      subjects: catalog.subjects.map((subject) =>
        subject.id === 'mathematiques'
          ? { ...subject, chapters: [pathChapter, ...subject.chapters] }
          : subject,
      ),
    }
    const page = mountPage(() => Promise.resolve(withPath), undefined, 'paths')
    await flushPromises()
    expect(page.find('h1').text()).toBe('Parcours')
    expect(page.findAll('h2').map((title) => title.text())).toEqual([
      'Informatique',
      'Mathématiques',
    ])
    expect(page.findAll('.chapter h3').map((title) => title.text())).toEqual(['Parcours'])
    expect(page.findAll('.subject-path summary').map((line) => line.text())).toEqual([
      "Les 2 cours, dans l'ordre",
      "Le cours, dans l'ordre",
    ])
    expect(page.find('[aria-current="page"]').text()).toBe('~/Parcours')
  })

  it('lists subjects, chapters and courses in the order of the catalog', async () => {
    const page = mountPage(() => Promise.resolve(catalog))
    expect(page.text()).toContain('Chargement des cours…')
    await flushPromises()

    expect(page.findAll('h2').map((title) => title.text())).toEqual([
      'Informatique',
      'Mathématiques',
    ])
    expect(page.text()).toContain('Programmation et modélisation')
    expect(page.findAll('h3').map((title) => title.text())).toEqual(['Python', 'UML', 'Algèbre'])
    const links = page.findAllComponents(RouterLinkStub).filter((link) => !link.classes('home-tab'))
    expect(links.map((link) => [link.text(), link.props('to')])).toEqual([
      ['Programmation objet', '/cours/informatique/python/poo'],
      ['UML 2 par la pratique', '/cours/informatique/uml/uml2'],
      ['Matrices', '/cours/mathematiques/algebre/matrices'],
    ])
    expect(page.text()).toContain('Classes et objets')
  })

  it('shows each course as a card with its summary under the title', async () => {
    const page = mountPage(() => Promise.resolve(catalog))
    await flushPromises()
    expect(page.find('h1').classes()).toContain('aurora-title')
    expect(page.find('h2').classes()).toContain('section-mark')
    const card = page.find('ul.course-cards li.card')
    expect(card.find('p.summary').text()).toBe('Classes et objets')
  })

  it('says when no course is published yet', async () => {
    const page = mountPage(() => Promise.resolve({ ...catalog, subjects: [] }))
    await flushPromises()
    expect(page.text()).toContain("Aucun cours n'est publié pour l'instant.")
  })

  it('asks to reload when the content has a newer format', async () => {
    const page = mountPage(() => Promise.resolve({ ...catalog, schemaVersion: 2 }))
    await flushPromises()
    expect(page.find('[role="alert"]').text()).toBe('Le site a été mis à jour : recharge la page.')
  })

  it('says when the courses could not be loaded, and tries again on demand', async () => {
    let calls = 0
    const page = mountPage(() =>
      ++calls === 1 ? Promise.reject(new Error('réseau')) : Promise.resolve(catalog),
    )
    await flushPromises()
    expect(page.find('[role="alert"]').text()).toBe(
      "Les cours n'ont pas pu être chargés. Vérifie ta connexion puis réessaie.",
    )
    expect(page.find('svg.golden-spiral').classes()).toContain('kind-network')
    await page.find('button.retry').trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.findAll('.card')).toHaveLength(3)
  })

  it('lists only the courses of one subject, under its name', async () => {
    const page = mountPage(() => Promise.resolve(catalog), 'informatique')
    await flushPromises()
    expect(page.find('h1').text()).toBe('Informatique')
    expect(page.findAll('h2'), `the subject is the page title`).toHaveLength(0)
    expect(page.text()).toContain('Programmation et modélisation')
    expect(page.findAll('h3').map((title) => title.text())).toEqual(['Python', 'UML'])
    expect(page.text()).not.toContain('Matrices')
  })

  it('gives each chapter title the anchor the breadcrumb of a course leads to', async () => {
    const page = mountPage(() => Promise.resolve(catalog), 'informatique')
    await flushPromises()
    expect(page.findAll('h3').map((title) => title.attributes('id'))).toEqual([
      'chapitre-python',
      'chapitre-uml',
    ])
  })

  it('gives no anchor to chapters listed for several subjects, where names repeat', async () => {
    const page = mountPage(() => Promise.resolve(catalog))
    await flushPromises()
    expect(page.findAll('h3[id]')).toHaveLength(0)
  })

  it('shows the golden rosette when the subject does not exist', async () => {
    const page = mountPage(() => Promise.resolve(catalog), 'chimie')
    await flushPromises()
    expect(page.findAll('h1').map((title) => title.text())).toEqual(['Matière introuvable'])
    expect(page.find('svg.golden-spiral').exists()).toBe(true)
    expect(page.text()).toContain('/matiere/chimie')
    expect(page.text()).toContain("Cette matière n'existe pas.")
    expect(window.document.title.startsWith('Matière introuvable')).toBe(true)
  })

  describe('with a course started', () => {
    afterEach(() => useProgressStorage(null))
    const saved = JSON.stringify({
      version: 1,
      courses: {
        'informatique/uml/uml2': { percent: 12, section: null, read: false, visitedAt: 'x' },
      },
    })
    const storage = { getItem: () => saved, setItem: () => {}, removeItem: () => {} }

    it('offers to take it up again above the list', async () => {
      useProgressStorage(storage)
      const page = mountPage(() => Promise.resolve(catalog))
      await flushPromises()
      const resume = page.find('.resume-card')
      expect(resume.text()).toContain('UML 2 par la pratique')
      expect(resume.text()).toContain('lu à 12 %')
      expect(resume.findComponent(RouterLinkStub).props('to')).toBe('/cours/informatique/uml/uml2')
    })

    it('not on the page of one subject', async () => {
      useProgressStorage(storage)
      const page = mountPage(() => Promise.resolve(catalog), 'informatique')
      await flushPromises()
      expect(page.find('.resume-card').exists()).toBe(false)
    })
  })
})
