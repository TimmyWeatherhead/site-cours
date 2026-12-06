import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import SiteAuthor from '../SiteAuthor.vue'
import { contentRepositoryKey } from '../contentRepository.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: 'Timmy Weatherhead',
  licence: null,
  levels: [],
  subjects: [],
}

async function mountAuthor(author: string | null) {
  const repository: ContentRepository = {
    loadCatalog: () => Promise.resolve({ ...catalog, author }),
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: { template: '<div />' } }],
  })
  const name = mount(SiteAuthor, {
    global: { plugins: [router], provide: { [contentRepositoryKey as symbol]: repository } },
  })
  await flushPromises()
  return name
}

describe('SiteAuthor', () => {
  it('writes the author of the courses, the first name light and the rest bold', async () => {
    const name = await mountAuthor('Timmy Weatherhead')
    expect(name.text()).toBe('Timmy Weatherhead')
    expect(name.find('.last').text()).toBe('Weatherhead')
  })

  it('leads to the home page, with its tabs', async () => {
    const name = await mountAuthor('Timmy Weatherhead')
    const link = name.find('a')
    expect(link.attributes('href')).toBe('/')
    expect(link.attributes('aria-label')).toBe('Accueil : Timmy Weatherhead')
  })

  it('writes a single-word name all bold', async () => {
    const name = await mountAuthor('Timmy')
    expect(name.find('.first').exists()).toBe(false)
    expect(name.find('.last').text()).toBe('Timmy')
  })

  it('shows nothing when the courses name no author', async () => {
    const name = await mountAuthor(null)
    expect(name.html()).toBe('<!--v-if-->')
  })

  it('shows on wide screens only, in spaced capitals with the aurora gradient', () => {
    const style = readFileSync('src/catalog/ui/SiteAuthor.vue', 'utf8')
    expect(style).toMatch(/\.site-author\s*\{[^}]*display:\s*none/)
    expect(style).toMatch(
      /@media \(min-width: 64rem\)\s*\{\s*\.site-author\s*\{[^}]*display:\s*block/,
    )
    expect(style).toMatch(/text-transform:\s*uppercase/)
    expect(style).toMatch(
      /var\(--color-text\) 20%,\s*var\(--color-accent\) 60%,\s*var\(--color-violet\)/,
    )
  })
})
