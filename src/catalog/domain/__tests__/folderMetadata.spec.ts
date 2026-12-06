import { describe, expect, it } from 'vitest'
import type { FrontMatterValue } from '../frontMatter.ts'
import { readFolderMetadata } from '../folderMetadata.ts'

const fields = (entries: Record<string, FrontMatterValue>) => new Map(Object.entries(entries))

describe('readFolderMetadata', () => {
  it('reads name, order and description', () => {
    const result = readFolderMetadata(
      fields({ nom: 'Modélisation UML', ordre: 2, description: 'Diagrammes et méthode.' }),
    )
    expect(result.metadata).toEqual({
      name: 'Modélisation UML',
      order: 2,
      description: 'Diagrammes et méthode.',
    })
    expect(result.warnings).toEqual([])
  })

  it('returns empty metadata without warning when the folder has no index.md fields', () => {
    expect(readFolderMetadata(new Map())).toEqual({ metadata: {}, warnings: [] })
  })

  it('keeps a name written as a number as text', () => {
    expect(readFolderMetadata(fields({ nom: 2026 })).metadata).toEqual({ name: '2026' })
  })

  it('ignores an order that is not a whole number, with a warning', () => {
    const result = readFolderMetadata(fields({ ordre: 'premier' }))
    expect(result.metadata).toEqual({})
    expect(result.warnings).toEqual([{ code: 'invalid-value', detail: 'ordre' }])
  })

  it('ignores a list where a text is expected, with a warning', () => {
    const result = readFolderMetadata(fields({ nom: ['a', 'b'], description: [] }))
    expect(result.metadata).toEqual({})
    expect(result.warnings).toEqual([
      { code: 'invalid-value', detail: 'nom' },
      { code: 'invalid-value', detail: 'description' },
    ])
  })

  it('warns about an unknown field without refusing the rest', () => {
    const result = readFolderMetadata(fields({ nom: 'Python', auteur: 'moi' }))
    expect(result.metadata).toEqual({ name: 'Python' })
    expect(result.warnings).toEqual([{ code: 'unknown-field', detail: 'auteur' }])
  })

  it('accepts the levels field only in the root index.md', () => {
    const levels = fields({ nom: 'Cours', niveaux: ['Débutant', 'Expert'] })
    expect(readFolderMetadata(levels, { isRoot: true }).warnings).toEqual([])
    expect(readFolderMetadata(levels).warnings).toEqual([
      { code: 'unknown-field', detail: 'niveaux' },
    ])
  })

  it('accepts the school years field only in the root index.md', () => {
    const grades = fields({ classes: ['3ème', 'BAC+1'] })
    expect(readFolderMetadata(grades, { isRoot: true }).warnings).toEqual([])
    expect(readFolderMetadata(grades).warnings).toEqual([
      { code: 'unknown-field', detail: 'classes' },
    ])
  })

  it('accepts the author and licence fields only in the root index.md', () => {
    const credits = fields({ auteur: 'Timmy Weatherhead', licence: 'CC BY-SA 4.0' })
    expect(readFolderMetadata(credits, { isRoot: true }).warnings).toEqual([])
    expect(readFolderMetadata(credits).warnings).toEqual([
      { code: 'unknown-field', detail: 'auteur' },
      { code: 'unknown-field', detail: 'licence' },
    ])
  })
})
