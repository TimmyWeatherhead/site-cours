import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import CatalogSidebar from '../CatalogSidebar.vue'
import { contentRepositoryKey } from '../contentRepository.ts'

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
  ],
}

async function mountSidebar(loadCatalog: ContentRepository['loadCatalog'], path = '/') {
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
    global: { plugins: [router], provide: { [contentRepositoryKey as symbol]: repository } },
  })
  await flushPromises()
  return sidebar
}

describe('CatalogSidebar', () => {
  it('lists the subjects, their chapters and their courses, in the catalog order', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve(catalog))

    const nav = sidebar.find('nav[aria-label="Catalogue"]')
    expect(nav.findAll('.subject-name').map((name) => name.text())).toEqual(['Informatique'])
    expect(nav.findAll('.chapter-name').map((name) => name.text())).toEqual(['Python', 'UML'])
    expect(nav.findAll('a').map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['Informatique', '/matiere/informatique'],
      ['Programmation objet', '/cours/informatique/python/poo'],
      ['Héritage', '/cours/informatique/python/heritage'],
      ['UML 2 par la pratique', '/cours/informatique/uml/uml2'],
    ])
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

    const current = sidebar.findAll('a[aria-current="page"]')
    expect(current.map((link) => link.text())).toEqual(['Héritage'])
  })

  it('says when the catalog cannot be loaded', async () => {
    const sidebar = await mountSidebar(() => Promise.reject(new Error('réseau')))
    expect(sidebar.find('[role="alert"]').text()).toBe("Le catalogue n'a pas pu être chargé.")
  })

  it('asks to reload when the site was updated', async () => {
    const sidebar = await mountSidebar(() => Promise.resolve({ ...catalog, schemaVersion: 2 }))
    expect(sidebar.find('[role="alert"]').text()).toBe(
      'Le site a été mis à jour : recharge la page.',
    )
  })

  it('writes the chapters in the code font and shows the open course as a pill', () => {
    const style = readFileSync('src/catalog/ui/CatalogSidebar.vue', 'utf8')
    expect(style).toMatch(/\.chapter-name\s*\{[^}]*font-family:\s*var\(--font-code\)/)
    expect(style).toMatch(
      /a\[aria-current='page'\]\s*\{[^}]*background:\s*color-mix\([^)]*var\(--color-accent\)/,
    )
  })
})
