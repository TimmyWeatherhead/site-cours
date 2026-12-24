import { describe, expect, it } from 'vitest'
import type { CourseSummaryDocument, SubjectDocument } from '../contentDocuments.ts'
import { chapterPlace, MENU_TOP, subjectPlace } from '../../../navigation/domain/menuPlace.ts'
import { menuLevel, menuPlaceOfPage, tipSheets } from '../sidebarSections.ts'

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

describe('menuLevel', () => {
  const subjects = [maths, informatique]

  it('is the list of the subjects at the top', () => {
    expect(menuLevel(subjects, MENU_TOP)).toEqual({ kind: 'subjects' })
  })

  it('is the chapters of a subject, then the courses of a chapter with the chapter after it', () => {
    expect(menuLevel(subjects, subjectPlace('mathematiques'))).toEqual({
      kind: 'chapters',
      subject: maths,
    })
    expect(menuLevel(subjects, chapterPlace('mathematiques', 'fil-1'))).toEqual({
      kind: 'courses',
      subject: maths,
      chapter: maths.chapters[1],
      next: maths.chapters[2],
    })
  })

  it('has no chapter after the last one', () => {
    expect(menuLevel(subjects, chapterPlace('mathematiques', 'tips'))).toMatchObject({
      next: undefined,
    })
  })

  it('goes up one level when the catalog no longer has the place', () => {
    expect(menuLevel(subjects, chapterPlace('mathematiques', 'fil-9')).kind).toBe('chapters')
    expect(menuLevel(subjects, chapterPlace('chimie', 'fil-1')).kind).toBe('subjects')
  })
})

describe('menuPlaceOfPage', () => {
  it('is the chapter of the course being read', () => {
    expect(menuPlaceOfPage([maths, informatique], '/cours/mathematiques/fil-2/vecteurs')).toEqual(
      chapterPlace('mathematiques', 'fil-2'),
    )
  })

  it('is the subject on the page of a subject', () => {
    expect(menuPlaceOfPage([maths], '/matiere/mathematiques')).toEqual(
      subjectPlace('mathematiques'),
    )
  })

  it('is none on a page outside the subjects or for an unknown course', () => {
    expect(menuPlaceOfPage([maths], '/recherche')).toBeUndefined()
    expect(menuPlaceOfPage([maths], '/cours/mathematiques/fil-9/inconnu')).toBeUndefined()
  })
})
