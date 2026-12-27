/** A small course site for the tests of its pages: two subjects, three years, a path and tips. */
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import type {
  CatalogDocument,
  ChapterDocument,
  CourseSummaryDocument,
} from '../../../catalog/application/contentDocuments.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import PathsPage from '../../../catalog/ui/PathsPage.vue'
import SubjectPage from '../../subject/SubjectPage.vue'
import CoursesPage from '../CoursesPage.vue'

const course = (id: string, title: string, grade: string | null = null): CourseSummaryDocument => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  grade,
  series: null,
  contentPath: `courses/${id}.json`,
})
const chapter = (id: string, name: string, courses: CourseSummaryDocument[]): ChapterDocument => ({
  id,
  name,
  description: null,
  courses,
})

export const CATALOG: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-26T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  grades: [
    { id: 'seconde', name: 'Seconde' },
    { id: 'terminale', name: 'Terminale' },
    { id: 'bac-1', name: 'BAC+1' },
  ],
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      description: 'Des fils qui relient les notions',
      chapters: [
        chapter('parcours', 'Parcours', [course('maths/parcours/fils', 'Les fils rouges')]),
        chapter('fil-1', 'Fil 1 · Linéarité', [
          course('maths/fil-1/integrales', 'Intégrales', 'terminale'),
          course('maths/fil-1/taylor', 'Taylor', 'bac-1'),
        ]),
        chapter('fil-2', 'Fil 2 · Géométrie', [
          course('maths/fil-2/vecteurs', 'Vecteurs', 'seconde'),
        ]),
        chapter('tips', 'Tips', [course('maths/tips/3eme', 'Tips 3ème')]),
      ],
    },
    {
      id: 'physique',
      name: 'Physique',
      description: null,
      chapters: [chapter('ondes', 'Ondes', [course('physique/ondes/son', 'Le son', 'terminale')])],
    },
  ],
}

export async function openPage(
  address: string,
  loadCatalog: () => Promise<CatalogDocument> = () => Promise.resolve(CATALOG),
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: CoursesPage },
      { path: '/classe/:grade', component: CoursesPage, props: true },
      { path: '/matiere/:subject', component: SubjectPage, props: true },
      { path: '/parcours', component: PathsPage },
      { path: '/recherche', name: 'search', component: { template: '<p />' } },
      { path: '/:path(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push(address)
  const page = mount(
    { template: '<RouterView />' },
    {
      attachTo: document.body,
      global: {
        plugins: [router],
        provide: {
          [contentRepositoryKey as symbol]: {
            loadCatalog,
            loadCourse: () => Promise.reject(new Error('not used')),
          },
        },
      },
    },
  )
  await flushPromises()
  const texts = (selector: string) => page.findAll(selector).map((found) => found.text())
  const press = async (selector: string, label: string) => {
    const found = page.findAll(selector).find((item) => item.text().startsWith(label))
    if (!found) throw new Error(`No « ${label} » among: ${texts(selector).join(', ')}`)
    await found.trigger('click')
    await flushPromises()
  }
  return { page, router, texts, press }
}

/** Progress of a visitor, as the site saves it. */
export function savedProgress(courses: Record<string, { percent: number; read?: boolean }>) {
  const saved = JSON.stringify({
    version: 1,
    courses: Object.fromEntries(
      Object.entries(courses).map(([id, { percent, read = false }], index) => [
        id,
        { percent, read, section: null, visitedAt: `2026-12-2${index}T10:00:00.000Z` },
      ]),
    ),
  })
  return { getItem: () => saved, setItem: () => {}, removeItem: () => {} }
}
