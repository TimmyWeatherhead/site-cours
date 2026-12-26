import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument, CourseDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStorage,
} from '../../../app/progress/readingProgress.ts'
import { useProgressStorage } from '../../../app/progress/useReadingProgress.ts'
import CoursePage from '../CoursePage.vue'
import { PATH_CHAPTER_ID } from '../../domain/pageKind.ts'
import { contentRepositoryKey } from '../contentRepository.ts'
import type { ReadingGuideDocument } from '../../../reading/application/readingGuide.ts'
import { readingGuideSourceKey } from '../../../reading/ui/readingGuideSource.ts'
import { READER_GRADE_STORAGE_KEY } from '../../../reading/ui/readerGrade.ts'
import { DETAIL_STORAGE_KEY, useDetailRank } from '../../../reading/ui/calculationDetail.ts'
import { DEFAULT_DETAIL_RANK } from '../../../reading/domain/calculationDetail.ts'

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
        {
          id: 'python',
          name: 'Python',
          description: null,
          courses: [
            {
              id: 'informatique/python/poo',
              title: 'Programmation objet',
              summary: 'Classes et objets en Python',
              tags: ['python', 'poo'],
              level: { min: 'debutant', max: 'avance' },
              series: null,
              contentPath: 'courses/informatique/python/poo.json',
            },
            {
              id: 'informatique/python/heritage',
              title: 'Héritage',
              summary: null,
              tags: [],
              level: null,
              series: null,
              contentPath: 'courses/informatique/python/heritage.json',
            },
          ],
        },
      ],
    },
  ],
}

const document: CourseDocument = {
  schemaVersion: 1,
  id: 'informatique/python/poo',
  toc: [
    { number: '1', anchor: 'les-classes', text: 'Les classes', depth: 1 },
    { number: '1.1', anchor: 'attributs', text: 'Attributs', depth: 2 },
  ],
  html:
    '<h2 id="les-classes">1 Les classes</h2><p>Une classe…</p>' +
    '<h3 id="attributs">1.1 Attributs</h3>' +
    '<p><img src="media/informatique/python/classe.svg" alt="Classe"></p>' +
    '<p><a href="/cours/informatique/uml/uml2#acteurs">Voir UML</a></p>' +
    '<pre><code>print("une ligne de code très longue")</code></pre>',
}

function testRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<p />' } },
      { path: '/recherche', name: 'search', component: { template: '<p />' } },
      { path: '/:path(.*)', component: { template: '<p />' } },
    ],
  })
}

function mountPage(id: string, repository: Partial<ContentRepository> = {}, router = testRouter()) {
  const full: ContentRepository = {
    loadCatalog: () => Promise.resolve(catalog),
    loadCourse: () => Promise.resolve(document),
    ...repository,
  }
  return mount(CoursePage, {
    props: { id },
    global: { plugins: [router], provide: { [contentRepositoryKey as symbol]: full } },
  })
}

describe('CoursePage', () => {
  // The site's name, as index.html gives it before any page is shown.
  beforeAll(() => {
    window.document.title = 'Cours'
  })

  it('says the course is loading, until it arrives', async () => {
    const page = mountPage('informatique/python/poo')
    expect(page.text()).toContain('Chargement du cours…')
    await flushPromises()
    expect(page.text()).not.toContain('Chargement du cours…')
  })

  it('shows the place, the title, the summary, the table of contents and the course', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    const breadcrumb = page.find('nav[aria-label="Fil d\'Ariane"]')
    expect(breadcrumb.text()).toBe('Informatique › Python › Programmation objet')
    const here = breadcrumb.find('[aria-current="page"]')
    expect(here.text(), 'the last step is the page itself, not a link').toBe('Programmation objet')
    expect(here.element.tagName).not.toBe('A')
    const steps = page.findAll('nav[aria-label="Fil d\'Ariane"] a')
    expect(steps.map((step) => [step.text(), step.attributes('href')])).toEqual([
      ['Informatique', '/matiere/informatique'],
      ['Python', '/matiere/informatique#chapitre-python'],
    ])
    expect(page.find('h1').text()).toBe('Programmation objet')
    expect(page.text()).toContain('Classes et objets en Python')
    const entries = page.findAll('nav[aria-label="Sommaire"] a')
    expect(entries.map((entry) => [entry.text(), entry.attributes('href')])).toEqual([
      ['1 Les classes', '#les-classes'],
      ['1.1 Attributs', '#attributs'],
    ])
    expect(page.find('article h2#les-classes').text()).toBe('1 Les classes')
    expect(page.find('article h2#les-classes .heading-link').exists()).toBe(true)
  })

  it('follows the size of the course once it has arrived, to fit its formulas when the window narrows', async () => {
    const watched: Element[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(element: Element) {
          watched.push(element)
        }
        disconnect() {}
      },
    )
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(watched).toContain(page.find('article').element)
    vi.unstubAllGlobals()
  })

  it('shows the reading time and the date of the last change, when the build gave them', async () => {
    const page = mountPage('informatique/python/poo', {
      loadCourse: () =>
        Promise.resolve({
          ...document,
          readingMinutes: 35,
          updatedAt: '2026-12-01T08:23:37+01:00',
        }),
    })
    await flushPromises()
    const facts = page.findAll('.course-facts li')
    expect(page.find('.course-line .reading-time').text()).toBe('≈ 35 min de lecture')
    expect(facts.map((fact) => fact.text())).toEqual(['↻mis à jour le 1 déc. 2026'])
    expect(page.find('.course-facts time').attributes('datetime')).toBe('2026-12-01')
  })

  it('shows the reference of the course, when it has one', async () => {
    const withReference = structuredClone(catalog)
    const [course] = withReference.subjects[0]?.chapters[0]?.courses ?? []
    Object.assign(course ?? {}, { reference: 'Timmy-INF-PYT-POOB-001' })
    const page = mountPage('informatique/python/poo', {
      loadCatalog: () => Promise.resolve(withReference),
    })
    await flushPromises()
    expect(page.findAll('.course-facts li').map((fact) => fact.text())).toEqual([
      '#ID : Timmy-INF-PYT-POOB-001',
    ])
  })

  it('shows neither for a course built before them', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(page.find('.course-facts').exists()).toBe(false)
  })

  describe('table of contents', () => {
    it('is folded under « Sommaire »', async () => {
      const page = mountPage('informatique/python/poo')
      await flushPromises()

      const folder = page.find('nav[aria-label="Sommaire"] details')
      expect(folder.find('summary').text()).toBe('Sommaire')
      expect((folder.element as HTMLDetailsElement).open).toBe(false)
      expect(folder.findAll('a')).toHaveLength(2)
    })

    it('stays above the text of a course that names no « Programme officiel »', async () => {
      const page = mountPage('informatique/python/poo')
      await flushPromises()
      expect(page.find('article .toc').exists()).toBe(false)
      expect(page.findAll('.toc')).toHaveLength(1)
    })

    it('goes in the text under the « Programme officiel », once, whatever course comes next', async () => {
      const programme =
        '<blockquote><p><strong>Programme officiel</strong> · BUT</p></blockquote><p>Suite</p>'
      const page = mountPage('informatique/python/poo', {
        loadCourse: () => Promise.resolve({ ...document, html: programme + document.html }),
      })
      await flushPromises()
      const tocs = page.element.getElementsByClassName('toc')
      const inText = () => {
        expect(tocs).toHaveLength(1)
        expect(page.get('article').element.contains(tocs[0]!)).toBe(true)
        expect(tocs[0]!.parentElement?.previousElementSibling?.localName).toBe('blockquote')
      }
      inText()
      await page.setProps({ id: 'informatique/python/heritage' })
      await flushPromises()
      inText()
      page.unmount()
    })
  })

  it('shows the levels and the tags of the course under its title', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    expect(page.find('.course-level').text()).toBe('Niveau : Débutant à Avancé')
    expect(page.find('h1').classes()).toContain('aurora-title')
    const tags = page.findAll('ul[aria-label="Étiquettes"] li')
    expect(tags.map((tag) => tag.text())).toEqual(['python', 'poo'])
  })

  it('links each tag to the courses that have it (V18)', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    const links = page.findAll('ul[aria-label="Étiquettes"] a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['python', '/recherche?etiquette=python'],
      ['poo', '/recherche?etiquette=poo'],
    ])
  })

  it('names a single level once', async () => {
    const chapter = catalog.subjects[0]!.chapters[0]!
    const [poo, ...others] = chapter.courses
    const single: CatalogDocument = {
      ...catalog,
      subjects: [
        {
          ...catalog.subjects[0]!,
          chapters: [
            {
              ...chapter,
              courses: [{ ...poo!, level: { min: 'avance', max: 'avance' } }, ...others],
            },
          ],
        },
      ],
    }
    const page = mountPage('informatique/python/poo', {
      loadCatalog: () => Promise.resolve(single),
    })
    await flushPromises()

    expect(page.find('.course-level').text()).toBe('Niveau : Avancé')
  })

  it('says who made the site in the head of the course', async () => {
    const page = mountPage('informatique/python/heritage')
    await flushPromises()
    expect(page.find('.course-head .maker-credit').text()).toBe('Réalisé par Marklhor')
  })

  it('shows no level and no tags for a course that has none', async () => {
    const page = mountPage('informatique/python/heritage')
    await flushPromises()

    expect(page.find('.course-level').exists()).toBe(false)
    expect(page.find('ul[aria-label="Étiquettes"]').exists()).toBe(false)
  })

  it('highlights in the table of contents the section being read', async () => {
    const tops: Record<string, number> = { 'les-classes': -200, attributs: 40 }
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return { top: tops[this.id] ?? 0 } as DOMRect
      })
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    const current = () => page.findAll('nav[aria-label="Sommaire"] a[aria-current="location"]')
    expect(current().map((link) => link.text())).toEqual(['1.1 Attributs'])

    tops.attributs = 500
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(current().map((link) => link.text())).toEqual(['1 Les classes'])
    spy.mockRestore()
    page.unmount()
  })

  it('places the reading line below the fixed header', async () => {
    window.document.documentElement.style.setProperty('--header-height', '100px')
    const tops: Record<string, number> = { 'les-classes': -200, attributs: 150 }
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return { top: tops[this.id] ?? 0 } as DOMRect
      })
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    const current = page.findAll('nav[aria-label="Sommaire"] a[aria-current="location"]')
    expect(current.map((link) => link.text())).toEqual(['1.1 Attributs'])
    spy.mockRestore()
    page.unmount()
    window.document.documentElement.style.removeProperty('--header-height')
  })

  it('lets the visitor switch to another version of the course', async () => {
    const chapter = catalog.subjects[0]!.chapters[0]!
    const [poo, heritage] = chapter.courses
    const withSeries: CatalogDocument = {
      ...catalog,
      subjects: [
        {
          ...catalog.subjects[0]!,
          chapters: [
            {
              ...chapter,
              courses: [
                { ...poo!, series: 'poo', level: { min: 'debutant', max: 'debutant' } },
                { ...heritage!, series: 'poo', level: { min: 'avance', max: 'avance' } },
              ],
            },
          ],
        },
      ],
    }
    const page = mountPage('informatique/python/poo', {
      loadCatalog: () => Promise.resolve(withSeries),
    })
    await flushPromises()

    const versions = page.find('nav[aria-label="Versions de ce cours"]')
    const items = versions.findAll('li')
    expect(items.map((item) => item.text())).toEqual(['Débutant', 'Avancé'])
    expect(items[0]!.find('[aria-current="page"]').text()).toBe('Débutant')
    expect(items[0]!.find('a').exists()).toBe(false)
    expect(items[1]!.find('a').attributes('href')).toBe('/cours/informatique/python/heritage')
  })

  it('offers no version choice for a course outside any series', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(page.find('nav[aria-label="Versions de ce cours"]').exists()).toBe(false)
  })

  it('names the browser tab after the course, and gives the name back on leaving', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(window.document.title).toBe('Programmation objet · Cours')

    page.unmount()
    expect(window.document.title).toBe('Cours')
  })

  it('loads the images from the content folder of the site', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(page.find('article img').attributes('src')).toBe(
      '/content/media/informatique/python/classe.svg',
    )
  })

  it('opens a linked course inside the site, without reloading it', async () => {
    const router = testRouter()
    const page = mountPage('informatique/python/poo', {}, router)
    await flushPromises()

    await page.find('article a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/cours/informatique/uml/uml2#acteurs')
  })

  it('lets the keyboard scroll a code block too wide for the page', async () => {
    const wide = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900)
    const box = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600)
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(page.find('article pre').attributes('tabindex')).toBe('0')
    wide.mockRestore()
    box.mockRestore()
  })

  it('lands on the section named in the address', async () => {
    const router = testRouter()
    await router.push('/cours/informatique/python/poo#les-classes')
    const scrolled: string[] = []
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this.id)
    }

    mountPage('informatique/python/poo', {}, router)
    await flushPromises()
    expect(scrolled).toEqual(['les-classes'])
  })

  it('lets the browser open a linked course in a new tab when asked', async () => {
    const router = testRouter()
    const page = mountPage('informatique/python/poo', {}, router)
    await flushPromises()
    const before = router.currentRoute.value.fullPath

    await page.find('article a').trigger('click', { ctrlKey: true })
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe(before)
  })

  it('ends with links to the neighbouring courses of the chapter', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()

    const section = page.find('nav[aria-label="Pour aller plus loin"]')
    expect(section.find('h2').text()).toBe('Pour aller plus loin')
    expect(section.findAll('a').map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['Cours suivant : Héritage', '/cours/informatique/python/heritage'],
    ])
  })

  it('has no such section when the course is alone in its chapter', async () => {
    const chapter = catalog.subjects[0]!.chapters[0]!
    const subject = catalog.subjects[0]!
    const alone: CatalogDocument = {
      ...catalog,
      subjects: [{ ...subject, chapters: [{ ...chapter, courses: chapter.courses.slice(0, 1) }] }],
    }
    const page = mountPage('informatique/python/poo', { loadCatalog: () => Promise.resolve(alone) })
    await flushPromises()
    expect(page.find('nav[aria-label="Pour aller plus loin"]').exists()).toBe(false)
  })

  it('says when the course does not exist', async () => {
    const page = mountPage('informatique/python/absent')
    await flushPromises()
    expect(page.find('h1').text()).toBe('Cours introuvable')
  })

  it('shows the golden rosette of the page not found, with the way back', async () => {
    const page = mountPage('informatique/python/absent')
    await flushPromises()
    expect(page.find('svg.golden-spiral').exists()).toBe(true)
    expect(page.text()).toContain('/cours/informatique/python/absent')
    expect(page.text()).toContain("Ce cours n'existe pas ou n'est plus publié.")
    const links = page.findAll('a.way').map((link) => link.attributes('href'))
    expect(links).toEqual(['/', '/recherche'])
    expect(window.document.title).toBe('Cours introuvable · Cours')
  })

  it('asks to reload when the content has a newer format', async () => {
    const page = mountPage('informatique/python/poo', {
      loadCatalog: () => Promise.resolve({ ...catalog, schemaVersion: 2 }),
    })
    await flushPromises()
    expect(page.text()).toContain('Le site a été mis à jour : recharge la page.')
  })

  it('says when the course could not be loaded, and tries again on demand', async () => {
    let calls = 0
    const page = mountPage('informatique/python/poo', {
      loadCatalog: () =>
        ++calls === 1 ? Promise.reject(new Error('réseau')) : Promise.resolve(catalog),
    })
    await flushPromises()
    expect(page.find('[role="alert"]').text()).toBe(
      "Le cours n'a pas pu être chargé. Vérifie ta connexion puis réessaie.",
    )
    expect(page.find('svg.golden-spiral').classes()).toContain('kind-network')
    await page.find('button.retry').trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.find('h1').text()).toBe('Programmation objet')
  })

  it('loads the new course when the id changes', async () => {
    const page = mountPage('informatique/python/absent')
    await flushPromises()
    await page.setProps({ id: 'informatique/python/poo' })
    await flushPromises()
    expect(page.find('h1').text()).toBe('Programmation objet')
  })

  it('offers a button to go back to the top while the reader scrolls up, a screen down', async () => {
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>()
    vi.stubGlobal('scrollTo', scrollTo)
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    const button = () => page.find('button.back-to-top')
    expect(button().exists()).toBe(false)

    // Reading, going down: the button hides nothing.
    Object.defineProperty(window, 'scrollY', { value: 2 * window.innerHeight, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(button().exists()).toBe(false)

    // Going back up: it shows.
    Object.defineProperty(window, 'scrollY', { value: window.innerHeight + 10, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(button().attributes('aria-label')).toBe('Remonter en haut de la page')
    expect(button().attributes('title')).toBe('Remonter en haut de la page')

    await button().trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })

    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(button().exists()).toBe(false)
    vi.unstubAllGlobals()
  })

  describe('« $ réviser »', () => {
    function memoryStorage(): ProgressStorage & { data: Record<string, string> } {
      const data: Record<string, string> = {}
      return {
        data,
        getItem: (key) => data[key] ?? null,
        setItem: (key, value) => void (data[key] = value),
        removeItem: (key) => void delete data[key],
      }
    }
    afterEach(() => useProgressStorage(null))

    it('marks the course read by hand, or takes it back, and keeps it in the browser', async () => {
      const storage = memoryStorage()
      useProgressStorage(storage)
      const page = mountPage('informatique/python/poo')
      await flushPromises()
      const bar = page.get('[role="group"][aria-label="Réviser ce cours"]')
      expect(page.get('.review-percent').text()).toBe('lu à 0 %')
      const button = bar.get('button')
      expect(button.attributes('aria-label')).toBe('Marquer comme lu')
      expect(button.attributes('aria-pressed')).toBe('false')

      await button.trigger('click')
      expect(button.attributes('aria-pressed')).toBe('true')
      expect(button.attributes('title')).toBe('Lu. Marquer comme non lu')
      expect(page.get('.review-percent').text()).toBe('lu à 100 %')
      expect(
        JSON.parse(storage.data[PROGRESS_STORAGE_KEY]!).courses['informatique/python/poo'],
      ).toMatchObject({ read: true })

      await button.trigger('click')
      expect(button.attributes('aria-pressed')).toBe('false')
      page.unmount()
    })

    it('prints the course, or saves it as PDF, from the sheet of the course', async () => {
      useProgressStorage(memoryStorage())
      const print = vi.spyOn(window, 'print').mockImplementation(() => {})
      const page = mountPage('informatique/python/poo')
      await flushPromises()
      const button = page
        .findAll('.course-sheet button')
        .find((candidate) => candidate.text().includes('Imprimer / PDF'))!
      await button.trigger('click')
      expect(print).toHaveBeenCalledOnce()
      print.mockRestore()
      page.unmount()
    })

    it('has no print button when the site is published with printing off', async () => {
      useProgressStorage(memoryStorage())
      window.document.documentElement.setAttribute('data-printing', 'off')
      const page = mountPage('informatique/python/poo')
      await flushPromises()
      const labels = page.findAll('.course-tools button').map((b) => b.text())
      expect(labels.some((label) => label.includes('Imprimer'))).toBe(false)
      window.document.documentElement.removeAttribute('data-printing')
      page.unmount()
    })

    describe('reading aloud', () => {
      const easyRead =
        '<details class="easy-read"><summary>Facile à lire</summary><p>Un texte simple.</p></details>'
      const withEasyRead: Partial<ContentRepository> = {
        loadCourse: () => Promise.resolve({ ...document, html: document.html + easyRead }),
      }
      afterEach(() => window.document.documentElement.removeAttribute('data-reading-aloud'))

      it('offers to listen to the course and to each easy-to-read box', async () => {
        useProgressStorage(memoryStorage())
        const page = mountPage('informatique/python/poo', withEasyRead)
        await flushPromises()
        expect(page.find('.listen-bar').exists()).toBe(true)
        expect(page.find('.easy-read-play').exists()).toBe(true)
        page.unmount()
      })

      it('offers nothing to listen to when the site is published with reading aloud off', async () => {
        useProgressStorage(memoryStorage())
        window.document.documentElement.setAttribute('data-reading-aloud', 'off')
        const page = mountPage('informatique/python/poo', withEasyRead)
        await flushPromises()
        expect(page.find('.listen-bar').exists()).toBe(false)
        expect(page.find('.listen-dock').exists()).toBe(false)
        expect(page.find('.easy-read-play').exists()).toBe(false)
        expect(page.find('details.easy-read').exists()).toBe(true)
        page.unmount()
      })
    })

    it('records how far down the text the reader is', async () => {
      const storage = memoryStorage()
      useProgressStorage(storage)
      const page = mountPage('informatique/python/poo')
      await flushPromises()
      const article = page.get('article').element
      vi.spyOn(article, 'getBoundingClientRect').mockReturnValue({
        top: -400,
        height: 2000,
      } as DOMRect)
      window.dispatchEvent(new Event('scroll'))
      await flushPromises()
      // (innerHeight 768 + 400) / 2000
      expect(page.text()).toContain('lu à 58 %')
      page.unmount()
    })
  })
})

describe('CoursePage, reading levels (B + C)', () => {
  const guide: ReadingGuideDocument = {
    schemaVersion: 1,
    grades: [
      { id: '3eme', name: '3ème', rank: 0 },
      { id: 'seconde', name: 'Seconde', rank: 1 },
      { id: 'terminale', name: 'Terminale', rank: 2 },
    ],
    reading: {
      reflectionMargin: 0.5,
      defaultWordsPerMinute: 200,
      wordsPerMinute: { '3ème': 100, Terminale: 200 },
    },
    courses: {
      'informatique/python/heritage': {
        title: 'Héritage',
        gradeRank: 1,
        prerequisites: [],
        words: 1000,
        minutes: 20,
      },
      'informatique/python/poo': {
        title: 'Programmation objet',
        gradeRank: 2,
        prerequisites: ['informatique/python/heritage'],
        words: 2000,
        minutes: 15,
      },
    },
    glossary: [
      {
        id: 'classe',
        term: 'Classe',
        forms: ['classe'],
        learnedAt: 'terminale',
        definitions: [{ grade: '3eme', text: 'Un moule à objets.' }],
      },
    ],
  }
  const withGuide = (shelf: CatalogDocument = catalog): ContentRepository => ({
    loadCatalog: () => Promise.resolve(shelf),
    loadCourse: () =>
      Promise.resolve({
        ...document,
        html:
          document.html + '<h2 id="plus">Approfondissement : métaclasses</h2><p>Très avancé.</p>',
      }),
  })
  function mountWithGuide(readingGuide: ReadingGuideDocument = guide, shelf = catalog) {
    return mount(CoursePage, {
      props: { id: 'informatique/python/poo' },
      global: {
        plugins: [testRouter()],
        provide: {
          [contentRepositoryKey as symbol]: withGuide(shelf),
          [readingGuideSourceKey as symbol]: {
            loadReadingGuide: () => Promise.resolve(readingGuide),
          },
        },
      },
    })
  }
  afterEach(() => window.localStorage.removeItem(READER_GRADE_STORAGE_KEY))

  it('reads the course at its own level until the visitor picks a year', async () => {
    const page = mountWithGuide()
    await flushPromises()
    expect(page.find('.reading-level select').element).toHaveProperty('value', '')
    expect(page.find('.reading-level option[value=""]').text()).toBe('Terminale')
    expect(page.find('.glossary-term').text()).toContain('Un moule à objets.')
    expect(page.find('.glossary-term--new').exists()).toBe(false)
    expect(page.find('.deep-toggle').exists()).toBe(false)
    page.unmount()
  })

  it('offers to check the bases only for a course that says what to read before it', async () => {
    const page = mountWithGuide()
    await flushPromises()
    const link = page.find('.bases a')
    expect(link.text()).toBe('Ai-je les bases ?')
    expect(link.attributes('href')).toBe('/s-entrainer?bases=informatique/python/poo')
    page.unmount()
    const poo = guide.courses['informatique/python/poo']!
    const alone = {
      ...guide,
      courses: { ...guide.courses, 'informatique/python/poo': { ...poo, prerequisites: [] } },
    }
    const without = mountWithGuide(alone)
    await flushPromises()
    expect(without.find('.bases').exists()).toBe(false)
    without.unmount()
  })

  it('ends the course with the cloud of its words defined by a standard', async () => {
    const page = mountWithGuide()
    await flushPromises()
    expect(page.find('.word-cloud').exists()).toBe(true)
    expect(page.findAll('.cloud-word').map((word) => word.text())).toEqual(['classe'])
    page.unmount()
  })

  it('keeps the cloud for real courses: none on a page of a path, like its resources', async () => {
    const [subject] = catalog.subjects
    const [chapter] = subject!.chapters
    const asPath: CatalogDocument = {
      ...catalog,
      subjects: [{ ...subject!, chapters: [{ ...chapter!, id: PATH_CHAPTER_ID }] }],
    }
    const page = mountWithGuide(guide, asPath)
    await flushPromises()
    expect(page.find('article').exists()).toBe(true)
    expect(page.find('.word-cloud').exists()).toBe(false)
    expect(page.text()).not.toContain('Les mots du cours')
    page.unmount()
  })

  it('offers no reading level for a course without an easier year', async () => {
    const withoutYear = {
      ...guide,
      courses: {
        ...guide.courses,
        'informatique/python/poo': {
          ...guide.courses['informatique/python/poo']!,
          gradeRank: null,
        },
      },
    }
    window.localStorage.setItem(READER_GRADE_STORAGE_KEY, '3eme')
    const page = mountWithGuide(withoutYear)
    await flushPromises()
    expect(page.find('.reading-level').exists()).toBe(false)
    expect(page.find('.reading-path').exists()).toBe(false)
    expect(page.find('.glossary-term--new').exists()).toBe(false)
    expect(page.find('.deep-toggle').exists()).toBe(false)
    page.unmount()
  })

  it('for an earlier year: explains the new words, folds the deep sections, shows the path', async () => {
    const page = mountWithGuide()
    await flushPromises()
    await page.find('.reading-level select').setValue('3eme')
    await flushPromises()

    expect(page.find('.glossary-term').text()).toContain('Un moule à objets.')
    expect(page.find('.deep-toggle').exists()).toBe(true)
    expect(page.find('.reading-path').text()).toContain('Depuis 3ème')
    expect(page.findAll('.reading-path li').map((step) => step.text())).toEqual([
      'Héritage',
      'ce cours',
    ])
    expect(window.localStorage.getItem(READER_GRADE_STORAGE_KEY)).toBe('3eme')
    page.unmount()
  })

  it('times the course and its path at the pace of the chosen year, time to think included', async () => {
    const page = mountWithGuide()
    await flushPromises()
    await page.find('.reading-level select').setValue('3eme')
    await flushPromises()
    // 2 000 words at 100 a minute, plus half of it to think; the path: 1 000 words.
    expect(page.text()).toContain('≈ 30 min de lecture')
    expect(page.find('.reading-path').text()).toContain('(≈ 15 min)')
    page.unmount()
  })
})

describe('CoursePage, detail of the calculations', () => {
  const steps =
    '<div class="calculation" role="group" aria-label="Calcul"><ul>' +
    '<li data-detail="4">règle</li><li data-detail="3">u</li>' +
    '<li data-detail="2">remplacer</li><li data-detail="1">résultat</li></ul></div>'
  const withCalculations = (count: number) => ({
    loadCourse: () => Promise.resolve({ ...document, html: document.html + steps.repeat(count) }),
  })
  const shown = (box: Element) =>
    Array.from(box.querySelectorAll('li'))
      .filter((step) => !step.hidden)
      .map((step) => step.textContent)

  afterEach(() => {
    window.localStorage.removeItem(DETAIL_STORAGE_KEY)
    useDetailRank().choose(DEFAULT_DETAIL_RANK)
  })

  it('offers no list for a course without calculation', async () => {
    const page = mountPage('informatique/python/poo')
    await flushPromises()
    expect(page.find('.calculation-detail').exists()).toBe(false)
  })

  it('shows the detailed calculations until the visitor chooses', async () => {
    const page = mountPage('informatique/python/poo', withCalculations(1))
    await flushPromises()
    expect(page.find('.calculation-detail select').element).toHaveProperty('value', '3')
    expect(shown(page.find('article .calculation').element)).toEqual(['u', 'remplacer', 'résultat'])
  })

  it('sets every calculation from the list, and keeps the choice in the browser', async () => {
    const page = mountPage('informatique/python/poo', withCalculations(2))
    await flushPromises()
    await page.find('.calculation-detail select').setValue('1')
    await flushPromises()
    for (const box of page.findAll('article .calculation')) {
      expect(shown(box.element)).toEqual(['résultat'])
    }
    expect(window.localStorage.getItem(DETAIL_STORAGE_KEY)).toBe('1')
  })

  it('gives each calculation its « − détail » and « + détail » buttons', async () => {
    const page = mountPage('informatique/python/poo', withCalculations(2))
    await flushPromises()
    const [first, second] = page.findAll('article .calculation')
    await first!.find('button[aria-label="Plus de détail pour ce calcul"]').trigger('click')
    expect(shown(first!.element)).toHaveLength(4)
    expect(shown(second!.element)).toHaveLength(3)
  })

  it('names the list apart from the reading level', async () => {
    const page = mountPage('informatique/python/poo', withCalculations(1))
    await flushPromises()
    expect(page.find('.calculation-detail').text()).toContain('Détail des calculs')
    const options = page.findAll('.calculation-detail option').map((option) => option.text())
    expect(options).toEqual(['Résultat seul', 'Étapes clés', 'Détaillé', 'Toutes les étapes'])
  })
})
