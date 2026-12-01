import { describe, expect, it } from 'vitest'
import { assembleCatalog, type CatalogInput } from '../catalog.ts'
import type { Course } from '../course.ts'
import type { FolderMetadata } from '../folderMetadata.ts'
import { createLevelScale } from '../levels.ts'

const levels = createLevelScale(['Débutant', 'Expert']).scale
const course = (id: string, title: string, extra: Partial<Course> = {}): Course => ({
  id,
  title,
  tags: [],
  draft: false,
  body: '',
  bodyFirstLine: 1,
  ...extra,
})
const input = (
  courses: [string, Course][],
  folders: Record<string, FolderMetadata> = {},
): CatalogInput => ({
  courses: courses.map(([path, value]) => ({ path, course: value })),
  folders: new Map(Object.entries(folders)),
  levels,
})

describe('assembleCatalog', () => {
  it('builds subject, chapter and course from one course', () => {
    const { catalog } = assembleCatalog(
      input([['informatique/python/poo.md', course('poo', 'La POO')]], {
        informatique: { name: 'Informatique' },
        'informatique/python': { name: 'Python', description: 'Le langage.' },
      }),
    )
    expect(catalog.levels).toBe(levels.levels)
    expect(catalog.subjects).toHaveLength(1)
    const [subject] = catalog.subjects
    expect(subject).toMatchObject({ id: 'informatique', name: 'Informatique' })
    expect(subject?.chapters[0]).toMatchObject({
      id: 'python',
      name: 'Python',
      description: 'Le langage.',
    })
    expect(subject?.chapters[0]?.courses[0]).toMatchObject({
      id: 'informatique/python/poo',
      path: 'informatique/python/poo.md',
      title: 'La POO',
    })
  })

  it('derives a missing folder name from the folder, with a warning', () => {
    const { catalog, warnings } = assembleCatalog(
      input([['analyse-du-besoin/uml/cas.md', course('cas', 'Cas')]], {
        'analyse-du-besoin': { name: 'Analyse' },
      }),
    )
    expect(catalog.subjects[0]?.name).toBe('Analyse')
    expect(catalog.subjects[0]?.chapters[0]?.name).toBe('Uml')
    expect(warnings).toEqual([
      { file: 'analyse-du-besoin/uml', code: 'derived-name', line: 1, detail: 'Uml' },
    ])
  })

  it('sorts subjects, chapters and courses by order, then name', () => {
    const { catalog } = assembleCatalog(
      input(
        [
          ['maths/algebre/b.md', course('b', 'Bêta')],
          ['maths/algebre/a.md', course('a', 'Alpha', { order: 2 })],
          ['maths/algebre/c.md', course('c', 'Gamma', { order: 1 })],
          ['maths/analyse/d.md', course('d', 'D')],
          ['info/python/e.md', course('e', 'E')],
        ],
        {
          maths: { name: 'Mathématiques', order: 1 },
          info: { name: 'Informatique' },
          'maths/algebre': { name: 'Algèbre' },
          'maths/analyse': { name: 'Analyse', order: 1 },
          'info/python': { name: 'Python' },
        },
      ),
    )
    expect(catalog.subjects.map((s) => s.id)).toEqual(['maths', 'info'])
    expect(catalog.subjects[0]?.chapters.map((c) => c.id)).toEqual(['analyse', 'algebre'])
    expect(catalog.subjects[0]?.chapters[1]?.courses.map((c) => c.title)).toEqual([
      'Gamma',
      'Alpha',
      'Bêta',
    ])
  })

  it('leaves drafts out of the catalog, silently', () => {
    const { catalog, warnings } = assembleCatalog(
      input([['info/python/a.md', course('a', 'A', { draft: true })]], {
        info: { name: 'Info' },
        'info/python': { name: 'Python' },
      }),
    )
    expect(catalog.subjects).toEqual([])
    expect(warnings).toEqual([])
  })

  it('places a course with matiere and chapitre, and names the folders it lands in', () => {
    const { catalog } = assembleCatalog(
      input([['info/python/a.md', course('a', 'A', { subject: 'Maths', chapter: 'Algèbre' })]], {
        maths: { name: 'Mathématiques' },
        'maths/algebre': { name: 'Algèbre' },
      }),
    )
    expect(catalog.subjects[0]).toMatchObject({ id: 'maths', name: 'Mathématiques' })
    expect(catalog.subjects[0]?.chapters[0]?.courses[0]?.id).toBe('maths/algebre/a')
  })

  it('leaves out a course at the root and passes on location warnings with the file', () => {
    const { catalog, warnings } = assembleCatalog(
      input(
        [
          ['a.md', course('a', 'A')],
          ['info/b.md', course('b', 'B')],
        ],
        { info: { name: 'Info' } },
      ),
    )
    expect(catalog.subjects[0]?.chapters[0]?.courses.map((c) => c.id)).toEqual(['info/info/b'])
    expect(warnings).toEqual([
      { file: 'a.md', code: 'course-at-root', line: 1, detail: 'a.md' },
      { file: 'info/b.md', code: 'unexpected-depth', line: 1, detail: 'info/b.md' },
    ])
  })

  describe('series', () => {
    const folders = {
      info: { name: 'Info' },
      'info/python': { name: 'Python' },
      'info/uml': { name: 'UML' },
    }
    const scale = createLevelScale(['Débutant', 'Intermédiaire', 'Expert']).scale
    const level = (id: string) => {
      const found = scale.levels.find((l) => l.id === id)
      if (!found) throw new Error(id)
      return { from: found, to: found }
    }

    it('groups the courses of a chapter with the same series, by level then order', () => {
      const { catalog, warnings } = assembleCatalog({
        ...input(
          [
            [
              'info/python/expert.md',
              course('expert', 'POO expert', { series: 'poo', level: level('expert') }),
            ],
            [
              'info/python/b2.md',
              course('b2', 'POO débutant 2', { series: 'poo', level: level('debutant'), order: 2 }),
            ],
            [
              'info/python/b1.md',
              course('b1', 'POO débutant 1', { series: 'poo', level: level('debutant'), order: 1 }),
            ],
            ['info/python/seul.md', course('seul', 'Seul', { series: 'seul' })],
            ['info/python/libre.md', course('libre', 'Libre')],
          ],
          folders,
        ),
        levels: scale,
      })
      expect(catalog.subjects[0]?.chapters[0]?.series).toEqual([
        { id: 'poo', courseIds: ['info/python/b1', 'info/python/b2', 'info/python/expert'] },
        { id: 'seul', courseIds: ['info/python/seul'] },
      ])
      expect(warnings).toEqual([])
    })

    it('keeps a series used in two chapters as two series, with a warning', () => {
      const { catalog, warnings } = assembleCatalog(
        input(
          [
            ['info/python/a.md', course('a', 'A', { series: 'modele' })],
            ['info/uml/b.md', course('b', 'B', { series: 'modele' })],
          ],
          folders,
        ),
      )
      const series = catalog.subjects[0]?.chapters.map((c) => c.series)
      expect(series).toEqual([
        [{ id: 'modele', courseIds: ['info/python/a'] }],
        [{ id: 'modele', courseIds: ['info/uml/b'] }],
      ])
      expect(warnings).toEqual([
        { file: 'info/uml/b.md', code: 'series-across-chapters', line: 1, detail: 'modele' },
      ])
    })
  })

  it('gives a duplicate course id a -2 suffix, with a warning', () => {
    const { catalog, warnings } = assembleCatalog(
      input(
        [
          ['info/python/poo.md', course('poo', 'A')],
          ['maths/algebre/poo.md', course('poo', 'B', { subject: 'info', chapter: 'python' })],
        ],
        { info: { name: 'Info' }, 'info/python': { name: 'Python' } },
      ),
    )
    expect(catalog.subjects[0]?.chapters[0]?.courses.map((c) => c.id)).toEqual([
      'info/python/poo',
      'info/python/poo-2',
    ])
    expect(warnings).toEqual([
      {
        file: 'maths/algebre/poo.md',
        code: 'duplicate-course-id',
        line: 1,
        detail: 'info/python/poo',
      },
    ])
  })
})
