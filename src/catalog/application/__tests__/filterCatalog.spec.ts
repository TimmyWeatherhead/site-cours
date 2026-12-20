import { describe, expect, it } from 'vitest'
import type { CourseSummaryDocument, SubjectDocument } from '../contentDocuments.ts'
import { countCourses, filterSubjects } from '../filterCatalog.ts'

const course = (id: string, title: string, tags: string[] = []): CourseSummaryDocument => ({
  id,
  title,
  summary: null,
  tags,
  level: null,
  series: null,
  contentPath: `courses/${id}.json`,
})

const subjects: SubjectDocument[] = [
  {
    id: 'informatique',
    name: 'Informatique',
    description: null,
    chapters: [
      {
        id: 'python',
        name: 'Python',
        description: null,
        courses: [
          course('informatique/python/poo', 'Programmation objet', ['poo']),
          course('informatique/python/heritage', 'Héritage'),
        ],
      },
      {
        id: 'uml',
        name: 'UML',
        description: null,
        courses: [course('informatique/uml/uml2', 'UML 2 par la pratique')],
      },
    ],
  },
  {
    id: 'maths',
    name: 'Mathématiques',
    description: null,
    chapters: [
      {
        id: 'analyse',
        name: 'Analyse',
        description: null,
        courses: [course('maths/analyse/derivees', 'Dérivées')],
      },
    ],
  },
]

describe('countCourses', () => {
  it('counts the courses of a subject, all chapters together', () => {
    expect(countCourses(subjects[0]!)).toBe(3)
    expect(countCourses(subjects[1]!)).toBe(1)
  })
})

describe('filterSubjects', () => {
  it('keeps everything when the filter is empty or blank', () => {
    expect(filterSubjects(subjects, '')).toBe(subjects)
    expect(filterSubjects(subjects, '   ')).toBe(subjects)
  })

  it('keeps the courses whose title matches, without minding case or accents', () => {
    const found = filterSubjects(subjects, 'HERIT')
    expect(found.map((subject) => subject.id)).toEqual(['informatique'])
    expect(found[0]!.chapters.map((chapter) => chapter.id)).toEqual(['python'])
    expect(found[0]!.chapters[0]!.courses.map((kept) => kept.title)).toEqual(['Héritage'])
  })

  it('keeps a whole chapter or subject when its name matches', () => {
    expect(filterSubjects(subjects, 'uml')[0]!.chapters[0]!.courses).toHaveLength(1)
    expect(countCourses(filterSubjects(subjects, 'mathematiques')[0]!)).toBe(1)
  })

  it('finds a course by one of its tags', () => {
    const found = filterSubjects(subjects, 'poo')
    expect(found[0]!.chapters[0]!.courses.map((kept) => kept.id)).toEqual([
      'informatique/python/poo',
    ])
  })

  it('finds a course by its reference, in full or in part', () => {
    const referenced = [
      {
        ...subjects[0]!,
        chapters: [
          {
            ...subjects[0]!.chapters[0]!,
            courses: [
              { ...course('poo', 'Programmation objet'), reference: 'Timmy-INF-PYT-POOB-001' },
              { ...course('heritage', 'Héritage'), reference: 'Timmy-INF-PYT-HERI-001' },
            ],
          },
        ],
      },
    ]
    const ids = (filter: string) =>
      filterSubjects(referenced, filter).flatMap(({ chapters }) =>
        chapters.flatMap(({ courses }) => courses.map(({ id }) => id)),
      )
    expect(ids('Timmy-INF-PYT-POOB-001')).toEqual(['poo'])
    expect(ids('inf-pyt')).toEqual(['poo', 'heritage'])
  })

  it('needs every word of the filter, in any order', () => {
    expect(countCourses(filterSubjects(subjects, 'pratique uml')[0]!)).toBe(1)
    expect(filterSubjects(subjects, 'pratique python')).toEqual([])
  })
})
