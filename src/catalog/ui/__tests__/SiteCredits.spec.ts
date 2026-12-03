import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { CatalogDocument } from '../../application/contentDocuments.ts'
import type { ContentRepository } from '../../application/ports/contentRepository.ts'
import SiteCredits from '../SiteCredits.vue'
import { contentRepositoryKey } from '../contentRepository.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: 'Timmy Weatherhead',
  licence: 'CC BY-SA 4.0',
  levels: [],
  subjects: [],
}

async function mountCredits(loaded: Partial<CatalogDocument> | Promise<never>) {
  const repository: ContentRepository = {
    loadCatalog: () =>
      loaded instanceof Promise ? loaded : Promise.resolve({ ...catalog, ...loaded }),
    loadCourse: () => Promise.reject(new Error('not used')),
  }
  const credits = mount(SiteCredits, {
    global: { provide: { [contentRepositoryKey as symbol]: repository } },
  })
  await flushPromises()
  return credits
}

describe('SiteCredits', () => {
  it('names the author and the licence of the courses', async () => {
    const credits = await mountCredits({})
    expect(credits.text()).toBe('Cours écrits par Timmy Weatherhead, sous licence CC BY-SA 4.0.')
  })

  it('names only the author when no licence is given', async () => {
    const credits = await mountCredits({ licence: null })
    expect(credits.text()).toBe('Cours écrits par Timmy Weatherhead.')
  })

  it('names only the licence when no author is given', async () => {
    const credits = await mountCredits({ author: null })
    expect(credits.text()).toBe('Cours sous licence CC BY-SA 4.0.')
  })

  it('shows nothing without author nor licence, even from a catalog written before them', async () => {
    const { author: _author, licence: _licence, ...older } = catalog
    const repository: ContentRepository = {
      loadCatalog: () => Promise.resolve(older as CatalogDocument),
      loadCourse: () => Promise.reject(new Error('not used')),
    }
    const credits = mount(SiteCredits, {
      global: { provide: { [contentRepositoryKey as symbol]: repository } },
    })
    await flushPromises()
    expect(credits.text()).toBe('')
  })

  it('shows nothing when the catalog cannot be loaded', async () => {
    const credits = await mountCredits(Promise.reject(new Error('réseau')))
    expect(credits.text()).toBe('')
  })
})
