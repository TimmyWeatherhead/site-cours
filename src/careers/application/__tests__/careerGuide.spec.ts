import { describe, expect, it } from 'vitest'
import { createGradeScale } from '../../../reading/domain/grades.ts'
import { roadmapFor, toCareerGuideDocument, type CareerGuideDocument } from '../careerGuide.ts'

const { scale } = createGradeScale(['3ème', 'Seconde', 'BAC+1'])

function guide(): ReturnType<typeof toCareerGuideDocument> {
  return toCareerGuideDocument({
    grades: scale.grades,
    subjects: [
      { id: 'maths', name: 'Mathématiques' },
      { id: 'gestion', name: 'Gestion' },
    ],
    courses: [
      { id: 'maths/f/a', subject: 'maths', title: 'A', gradeRank: 0, prerequisites: [] },
      { id: 'maths/f/b', subject: 'maths', title: 'B', gradeRank: 2, prerequisites: ['maths/f/a'] },
      {
        id: 'gestion/g/plan',
        subject: 'gestion',
        title: 'Plan',
        gradeRank: null,
        prerequisites: [],
      },
    ],
    profiles: {
      sectors: [{ id: 'aero', name: 'Aéro', courses: ['maths/f/b.md'], upcoming: [] }],
      functions: [
        {
          id: 'meth',
          name: 'Méthodes',
          family: 'Industrie',
          courses: ['gestion/g/plan.md', 'x.md'],
          upcoming: ['RDM'],
        },
        { id: 'web', name: 'Web', family: 'Numérique', courses: [], upcoming: ['HTML'] },
        { id: 'qual', name: 'Qualité', family: 'Industrie', courses: [], upcoming: ['SPC'] },
      ],
      posts: [
        { id: 'comp', name: 'Compagnon', targetGrade: 'seconde', courses: [], upcoming: [] },
        { id: 'inge', name: 'Ingénieur', courses: [], upcoming: [] },
      ],
    },
    resolve: (href) =>
      ({ 'maths/f/b.md': 'maths/f/b', 'gestion/g/plan.md': 'gestion/g/plan' })[href],
  })
}

describe('toCareerGuideDocument', () => {
  it('splits a family into its sub-domains, in the order of the file', () => {
    const { document } = toCareerGuideDocument({
      grades: scale.grades,
      subjects: [],
      courses: [],
      profiles: {
        sectors: [],
        functions: [
          {
            id: 'achats',
            name: 'Achats',
            family: 'Industrie',
            subfamily: 'Acquisition',
            courses: [],
            upcoming: [],
          },
          {
            id: 'meth',
            name: 'Méthodes',
            family: 'Industrie',
            subfamily: 'Production',
            courses: [],
            upcoming: [],
          },
          { id: 'web', name: 'Web', family: 'Numérique', courses: [], upcoming: [] },
          {
            id: 'appro',
            name: 'Appro',
            family: 'Industrie',
            subfamily: 'Acquisition',
            courses: [],
            upcoming: [],
          },
        ],
        posts: [],
      },
      resolve: () => undefined,
    })
    expect(
      document.families.map((family) => [
        family.name,
        family.subfamily,
        family.functions.map((fn) => fn.id),
      ]),
    ).toEqual([
      ['Industrie', 'Acquisition', ['achats', 'appro']],
      ['Industrie', 'Production', ['meth']],
      ['Numérique', undefined, ['web']],
    ])
  })

  it('resolves the course links, groups the functions by family and keeps the courses', () => {
    const { document, unresolved } = guide()
    expect(unresolved).toEqual(['x.md'])
    expect(document.schemaVersion).toBe(1)
    expect(document.sectors[0]?.courses).toEqual(['maths/f/b'])
    expect(document.families).toEqual([
      {
        name: 'Industrie',
        functions: [
          {
            id: 'meth',
            name: 'Méthodes',
            family: 'Industrie',
            courses: ['gestion/g/plan'],
            upcoming: ['RDM'],
          },
          { id: 'qual', name: 'Qualité', family: 'Industrie', courses: [], upcoming: ['SPC'] },
        ],
      },
      {
        name: 'Numérique',
        functions: [
          { id: 'web', name: 'Web', family: 'Numérique', courses: [], upcoming: ['HTML'] },
        ],
      },
    ])
    expect(document.courses['maths/f/b']).toEqual({
      title: 'B',
      gradeRank: 2,
      prerequisites: ['maths/f/a'],
      subject: 'maths',
    })
    expect(document.subjects).toHaveLength(2)
  })
})

describe('careers declared by a course', () => {
  it('puts the course in the roadmap of its careers, and reports an unknown one', () => {
    const { document, unknownCareers } = toCareerGuideDocument({
      grades: scale.grades,
      subjects: [],
      courses: [
        { id: 'maths/f/neuf', subject: 'maths', title: 'Neuf', gradeRank: 0, prerequisites: [] },
      ],
      profiles: {
        sectors: [],
        functions: [{ id: 'web', name: 'Web', family: 'Numérique', courses: [], upcoming: [] }],
        posts: [{ id: 'inge', name: 'Ingé', courses: [], upcoming: [] }],
      },
      declared: [{ courseId: 'maths/f/neuf', careers: ['Web', 'Inconnu'] }],
      resolve: () => undefined,
    })
    const roadmap = roadmapFor(document, { function: 'web', post: 'inge' })
    expect(roadmap?.steps.map((step) => step.id)).toEqual(['maths/f/neuf'])
    expect(unknownCareers).toEqual([{ courseId: 'maths/f/neuf', name: 'Inconnu' }])
  })
})

describe('roadmapFor', () => {
  const document: CareerGuideDocument = guide().document

  it('builds the roadmap of a sector, a function and a post chosen by id', () => {
    const roadmap = roadmapFor(document, { sector: 'aero', function: 'meth', post: 'inge' })
    expect(roadmap?.steps.map((step) => step.id)).toEqual([
      'maths/f/a',
      'maths/f/b',
      'gestion/g/plan',
    ])
    expect(roadmap?.upcoming).toEqual(['RDM'])
  })

  it('stops at the year of the post', () => {
    const roadmap = roadmapFor(document, { sector: 'aero', function: 'meth', post: 'comp' })
    expect(roadmap?.steps.filter((step) => step.essential).map((step) => step.id)).toEqual([
      'maths/f/a',
      'gestion/g/plan',
    ])
  })

  it('works without sector, and gives nothing for an unknown function or post', () => {
    expect(roadmapFor(document, { function: 'web', post: 'inge' })?.upcoming).toEqual(['HTML'])
    expect(roadmapFor(document, { function: 'nope', post: 'inge' })).toBeUndefined()
    expect(roadmapFor(document, { function: 'web', post: 'nope' })).toBeUndefined()
  })
})
