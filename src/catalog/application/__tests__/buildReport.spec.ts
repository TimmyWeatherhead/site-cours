import { describe, expect, it } from 'vitest'
import type { BuildWarning } from '../buildContent.ts'
import { createBuildReport, formatBuildReport } from '../buildReport.ts'
import type { CatalogDocument } from '../contentDocuments.ts'

const catalog = (courseCount: number): CatalogDocument => ({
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
          courses: Array.from({ length: courseCount }, (_, index) => ({
            id: `informatique/python/c${index}`,
            title: `C${index}`,
            summary: null,
            tags: [],
            level: null,
            series: null,
            contentPath: `courses/informatique/python/c${index}.json`,
          })),
        },
      ],
    },
  ],
})

const warnings: BuildWarning[] = [
  { file: 'informatique/python/poo.md', code: 'missing-image', line: 12, detail: 'img/x.png' },
  { file: 'poo.md', code: 'course-at-root', line: 1, detail: 'poo.md' },
  { file: 'informatique/python/poo.md', code: 'empty-alt-text', line: 8, detail: 'img/y.png' },
]

describe('createBuildReport', () => {
  it('counts courses, errors and warnings, and sorts problems by file then line', () => {
    expect(createBuildReport(catalog(4), warnings)).toEqual({
      generatedAt: '2026-12-01T10:00:00.000Z',
      publishedCourses: 4,
      errorCount: 1,
      warningCount: 2,
      problems: [
        {
          file: 'informatique/python/poo.md',
          line: 8,
          code: 'empty-alt-text',
          severity: 'warning',
          detail: 'img/y.png',
          message: 'Image sans texte alternatif',
        },
        {
          file: 'informatique/python/poo.md',
          line: 12,
          code: 'missing-image',
          severity: 'warning',
          detail: 'img/x.png',
          message: 'Image introuvable',
        },
        {
          file: 'poo.md',
          line: 1,
          code: 'course-at-root',
          severity: 'error',
          detail: 'poo.md',
          message: "Cours à la racine du dossier des cours : il n'est pas publié",
        },
      ],
    })
  })
})

describe('formatBuildReport', () => {
  it('groups the problems by file, in French, with the total', () => {
    expect(formatBuildReport(createBuildReport(catalog(4), warnings))).toBe(
      [
        'Contenu construit : 4 cours publiés.',
        '',
        'informatique/python/poo.md',
        '  ligne 8, avertissement : Image sans texte alternatif (img/y.png)',
        '  ligne 12, avertissement : Image introuvable (img/x.png)',
        'poo.md',
        "  ligne 1, erreur : Cours à la racine du dossier des cours : il n'est pas publié (poo.md)",
        '',
        'Total : 1 erreur, 2 avertissements.',
      ].join('\n'),
    )
  })

  it('says so when everything is clean, with French singular for 0 and 1', () => {
    expect(formatBuildReport(createBuildReport(catalog(1), []))).toBe(
      ['Contenu construit : 1 cours publié.', '', 'Total : 0 erreur, 0 avertissement.'].join('\n'),
    )
  })

  it('leaves out the parentheses when a problem has no detail', () => {
    const report = createBuildReport(catalog(1), [
      { file: 'a/b/c.md', code: 'unclosed-front-matter', line: 1, detail: '' },
    ])
    expect(formatBuildReport(report)).toContain(
      '  ligne 1, avertissement : En-tête non fermé : il manque la ligne --- de fin\n',
    )
  })
  it('counts a secret found in a prompt as an error, so that the strict build stops', () => {
    const report = createBuildReport(catalog(1), [
      { file: 'prompts.md', code: 'secret-in-prompt', line: 3, detail: 'a.md : jeton' },
    ])
    expect(report.errorCount).toBe(1)
    expect(report.problems[0]).toMatchObject({ severity: 'error', code: 'secret-in-prompt' })
  })
})
