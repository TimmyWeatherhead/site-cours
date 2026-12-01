import { describe, expect, it } from 'vitest'
import { assembleCatalog, type CatalogInput } from '../catalog'
import type { Course } from '../course'
import type { FolderMetadata } from '../folderMetadata'
import { createLevelScale } from '../levels'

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
})
