import { describe, expect, it } from 'vitest'
import { browseCatalog } from '../browseCatalog.ts'
import type { CatalogDocument } from '../contentDocuments.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [],
}

const repository = (loaded: CatalogDocument) => ({
  loadCatalog: () => Promise.resolve(loaded),
  loadCourse: () => Promise.reject(new Error('not used')),
})

describe('browseCatalog', () => {
  it('gives the catalog', async () => {
    expect(await browseCatalog(repository(catalog))).toEqual({ status: 'found', catalog })
  })

  it('answers unsupported-format for a catalog of another schema version', async () => {
    expect(await browseCatalog(repository({ ...catalog, schemaVersion: 2 }))).toEqual({
      status: 'unsupported-format',
    })
  })
})
