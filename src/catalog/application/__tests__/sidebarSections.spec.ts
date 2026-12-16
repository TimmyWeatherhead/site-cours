import { describe, expect, it } from 'vitest'
import type { CourseSummaryDocument, SubjectDocument } from '../contentDocuments.ts'
import { chapterBranch, subjectBranch } from '../../../navigation/domain/menuFolding.ts'
import { currentMenuBranch, lessonsByGrade, subjectLessons, tipSheets } from '../sidebarSections.ts'

const course = (id: string, title: string): CourseSummaryDocument => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})

const maths: SubjectDocument = {
  id: 'mathematiques',
  name: 'Mathématiques',
  description: null,
  chapters: [
    {
      id: 'parcours',
      name: 'Parcours',
      description: null,
      courses: [course('mathematiques/parcours/guide', 'Mode d’emploi')],
    },
    {
      id: 'fil-1',
      name: 'Fil 1',
      description: null,
      courses: [
        course('mathematiques/fil-1/proportions', 'Proportions'),
        course('mathematiques/fil-1/affine', 'Fonctions affines'),
      ],
    },
    {
      id: 'fil-2',
      name: 'Fil 2',
      description: null,
      courses: [course('mathematiques/fil-2/vecteurs', 'Vecteurs')],
    },
    {
      id: 'tips',
      name: 'Tips',
      description: null,
      courses: [
        course('mathematiques/tips/3eme', 'Tips 3ème'),
        course('mathematiques/tips/seconde', 'Tips 2nde'),
      ],
    },
  ],
}

const informatique: SubjectDocument = {
  id: 'informatique',
  name: 'Informatique',
  description: null,
  chapters: [
    {
      id: 'python',
      name: 'Python',
      description: null,
      courses: [course('informatique/python/poo', 'Programmation objet')],
    },
  ],
}

describe('subjectLessons', () => {
  it('lists every course of the subject, chapter after chapter, in their order', () => {
    expect(subjectLessons(maths).map((lesson) => lesson.id)).toEqual([
      'mathematiques/fil-1/proportions',
      'mathematiques/fil-1/affine',
      'mathematiques/fil-2/vecteurs',
    ])
  })

  it('leaves out the path pages and the tip sheets, which are not courses', () => {
    const ids = subjectLessons(maths).map((lesson) => lesson.id)
    expect(ids).not.toContain('mathematiques/parcours/guide')
    expect(ids).not.toContain('mathematiques/tips/3eme')
  })

  it('names the chapter of each course', () => {
    expect(subjectLessons(maths)[2]).toMatchObject({ title: 'Vecteurs', chapter: 'Fil 2' })
  })
})

describe('tipSheets', () => {
  it('gathers the tip sheets of every subject that has some, in subject order', () => {
    expect(tipSheets([maths, informatique])).toEqual([
      {
        subjectId: 'mathematiques',
        subject: 'Mathématiques',
        sheets: [
          { id: 'mathematiques/tips/3eme', title: 'Tips 3ème' },
          { id: 'mathematiques/tips/seconde', title: 'Tips 2nde' },
        ],
      },
    ])
  })

  it('is empty when no subject has tip sheets', () => {
    expect(tipSheets([informatique])).toEqual([])
  })

  it('counts every sheet', () => {
    expect(tipSheets([maths]).flatMap((group) => group.sheets)).toHaveLength(2)
  })
})

describe('lessonsByGrade', () => {
  const grades = [
    { id: '3eme', name: '3ème', rank: 0 },
    { id: 'seconde', name: 'Seconde', rank: 1 },
    { id: 'bac-1', name: 'BAC+1', rank: 2 },
  ]
  const rankOf = (ranks: Record<string, number | null>) => (id: string) => ranks[id] ?? null

  it('sorts the courses of the subject by school year, earliest first', () => {
    const groups = lessonsByGrade(
      maths,
      grades,
      rankOf({
        'mathematiques/fil-1/proportions': 2,
        'mathematiques/fil-1/affine': 0,
        'mathematiques/fil-2/vecteurs': 0,
      }),
    )
    expect(groups.map((group) => group.name)).toEqual(['3ème', 'BAC+1'])
    expect(groups[0]!.lessons.map((lesson) => lesson.title)).toEqual([
      'Fonctions affines',
      'Vecteurs',
    ])
  })

  it('leaves out the school years without a course of the subject', () => {
    const groups = lessonsByGrade(maths, grades, rankOf({}))
    expect(groups.map((group) => group.id)).not.toContain('seconde')
  })

  it('puts the courses without a school year last, under « Autres cours »', () => {
    const groups = lessonsByGrade(maths, grades, rankOf({ 'mathematiques/fil-1/proportions': 1 }))
    expect(groups.map((group) => group.name)).toEqual(['Seconde', 'Autres cours'])
    expect(groups[1]!.lessons).toHaveLength(2)
  })
})

describe('currentMenuBranch', () => {
  it('is the chapter of the course being read', () => {
    expect(currentMenuBranch([maths, informatique], '/cours/mathematiques/fil-2/vecteurs')).toEqual(
      chapterBranch('mathematiques', 'fil-2'),
    )
  })

  it('is the subject on the page of a subject', () => {
    expect(currentMenuBranch([maths], '/matiere/mathematiques')).toEqual(
      subjectBranch('mathematiques'),
    )
  })

  it('is none on a page outside the subjects or for an unknown course', () => {
    expect(currentMenuBranch([maths], '/recherche')).toBeUndefined()
    expect(currentMenuBranch([maths], '/cours/mathematiques/fil-9/inconnu')).toBeUndefined()
  })
})
