import { flushPromises, mount } from '@vue/test-utils'
import axe from 'axe-core'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import CoursesPage from '../app/courses/CoursesPage.vue'
import SubjectPage from '../app/subject/SubjectPage.vue'
import type { CatalogDocument, CourseDocument } from '../catalog/application/contentDocuments.ts'
import type { ContentRepository } from '../catalog/application/ports/contentRepository.ts'
import CoursePage from '../catalog/ui/CoursePage.vue'
import SearchPage from '../catalog/ui/SearchPage.vue'
import { courseSearchKey, type CourseSearch } from '../catalog/ui/courseSearch.ts'
import { contentRepositoryKey } from '../catalog/ui/contentRepository.ts'

/**
 * Automated accessibility check (2-7): axe-core on the real pages. Colour
 * contrast is left to the style tests, since jsdom computes no colours.
 */
const course = (name: string, title: string) => ({
  id: `informatique/python/${name}`,
  title,
  summary: 'Résumé',
  tags: ['python'],
  level: { min: 'debutant', max: 'avance' },
  series: 'poo',
  contentPath: `courses/informatique/python/${name}.json`,
})

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: 'Timmy Weatherhead',
  licence: 'CC BY-SA 4.0',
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
          courses: [course('poo', 'Programmation objet'), course('heritage', 'Héritage')],
        },
      ],
    },
  ],
}

const document_: CourseDocument = {
  schemaVersion: 1,
  id: 'informatique/python/poo',
  toc: [{ number: '1', anchor: 'les-classes', text: 'Les classes', depth: 1 }],
  html:
    '<h2 id="les-classes">1 Les classes</h2><p>Une classe…</p>' +
    '<pre><code class="hljs language-python"><span class="hljs-keyword">class</span> A: pass</code></pre>' +
    '<div class="table-scroll"><table><thead><tr><th>Terme</th></tr></thead>' +
    '<tbody><tr><td>Classe</td></tr></tbody></table></div>',
}

async function violationsAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: CoursesPage },
      { path: '/matiere/:subject', component: SubjectPage, props: true },
      { path: '/cours/:id(.*)', component: CoursePage, props: true },
      { path: '/recherche', component: SearchPage, props: (route) => ({ query: route.query.q }) },
    ],
  })
  await router.push(path)
  const repository: ContentRepository = {
    loadCatalog: () => Promise.resolve(catalog),
    loadCourse: () => Promise.resolve(document_),
  }
  const search: CourseSearch = () =>
    Promise.resolve({
      status: 'found',
      results: [
        {
          course: catalog.subjects[0]!.chapters[0]!.courses[0]!,
          subject: { id: 'informatique', name: 'Informatique' },
          chapter: { id: 'python', name: 'Python' },
          section: { anchor: 'les-classes', heading: 'Les classes' },
          excerpt: 'Une classe…',
        },
      ],
    })
  const app = mount(App, {
    attachTo: document.body,
    global: {
      plugins: [router],
      provide: {
        [contentRepositoryKey as symbol]: repository,
        [courseSearchKey as symbol]: search,
      },
    },
  })
  await flushPromises()
  const results = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  app.unmount()
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`)
}

describe('accessibility', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('finds no problem on the page of the courses', async () => {
    expect(await violationsAt('/')).toEqual([])
  })

  it('finds no problem on the page of a subject', async () => {
    expect(await violationsAt('/matiere/informatique')).toEqual([])
  })

  it('finds no problem on the search page with results', async () => {
    expect(await violationsAt('/recherche?q=classe')).toEqual([])
  })

  it('finds no problem on a course page', async () => {
    expect(await violationsAt('/cours/informatique/python/poo')).toEqual([])
  })
})
