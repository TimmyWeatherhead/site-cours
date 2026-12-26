import { describe, expect, it } from 'vitest'
import type { CatalogDocument, CourseSummaryDocument } from '../contentDocuments.ts'
import { coursesOfGrade, gradeChoices, gradeTitle, shownGrade } from '../gradeCourses.ts'

const course = (id: string, grade?: string | null): CourseSummaryDocument => ({
  id,
  title: id,
  summary: null,
  tags: [],
  level: null,
  ...(grade === undefined ? {} : { grade }),
  series: null,
  contentPath: `courses/${id}.json`,
})
const chapter = (id: string, courses: CourseSummaryDocument[]) => ({
  id,
  name: id,
  description: null,
  courses,
})
const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-26T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  grades: [
    { id: '3eme', name: '3ème' },
    { id: 'terminale', name: 'Terminale' },
    { id: 'bac-1', name: 'BAC+1' },
  ],
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      description: null,
      chapters: [
        chapter('parcours', [course('maths/parcours/guide', null)]),
        chapter('fil-1', [course('maths/fil-1/a', 'terminale'), course('maths/fil-1/b', 'bac-1')]),
      ],
    },
    {
      id: 'physique',
      name: 'Physique',
      description: null,
      chapters: [chapter('fil-1', [course('physique/fil-1/c', 'bac-1')])],
    },
  ],
}

describe('gradeChoices', () => {
  it('offers the years that have courses, easiest first, with their number', () => {
    expect(gradeChoices(catalog)).toEqual([
      { id: 'terminale', name: 'Terminale', courseCount: 1 },
      { id: 'bac-1', name: 'BAC+1', courseCount: 2 },
    ])
  })

  it('offers nothing with a catalog built before the years', () => {
    const { grades: _grades, ...older } = catalog
    expect(gradeChoices(older)).toEqual([])
  })
})

describe('coursesOfGrade', () => {
  it('keeps the courses of the year, without the chapters and subjects left empty', () => {
    const shown = coursesOfGrade(catalog.subjects, 'terminale')
    expect(shown.map(({ id }) => id)).toEqual(['maths'])
    expect(shown[0]?.chapters.map(({ id }) => id)).toEqual(['fil-1'])
    expect(shown[0]?.chapters[0]?.courses.map(({ id }) => id)).toEqual(['maths/fil-1/a'])
  })
})

describe('shownGrade', () => {
  const choices = gradeChoices(catalog)

  it('follows the address before the choice of the visitor', () => {
    expect(shownGrade(choices, 'bac-1', 'terminale')?.id).toBe('bac-1')
    expect(shownGrade(choices, undefined, 'terminale')?.id).toBe('terminale')
  })

  it('shows every course for an unknown year, or a year without course', () => {
    expect(shownGrade(choices, 'cm2', 'terminale')).toBeUndefined()
    expect(shownGrade(choices, undefined, '3eme')).toBeUndefined()
    expect(shownGrade(choices, undefined, null)).toBeUndefined()
  })
})

it('names the list of a year', () => {
  expect(gradeTitle('Terminale')).toBe('Cours de Terminale')
})
