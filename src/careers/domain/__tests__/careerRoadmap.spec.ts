import { describe, expect, it } from 'vitest'
import { careerRoadmap, type RoadmapCourse } from '../careerRoadmap.ts'

const course = (
  title: string,
  gradeRank: number | null,
  prerequisites: string[] = [],
  subject = 'maths',
): RoadmapCourse => ({ title, gradeRank, prerequisites, subject })

// pyth (0) → vec (1) → ps (2) → tor (4) ; mat (3) → tor ; plan has no year.
const COURSES: Record<string, RoadmapCourse> = {
  pyth: course('Pythagore', 0),
  vec: course('Vecteurs', 1, ['pyth']),
  ps: course('Produit scalaire', 2, ['vec']),
  mat: course('Matrices', 3, ['vec']),
  tor: course('Torseurs', 4, ['ps', 'mat']),
  fia: course('Fiabilité', 5, ['mat']),
  plan: course('Chemin critique', null, [], 'gestion'),
}

const choice = (courses: string[], upcoming: string[] = []) => ({ courses, upcoming })

describe('careerRoadmap', () => {
  it('lists the essential courses and the courses to read before, easiest first', () => {
    const roadmap = careerRoadmap({
      choices: [choice(['tor'])],
      targetRank: null,
      courses: COURSES,
    })
    expect(roadmap.steps.map((step) => step.id)).toEqual(['pyth', 'vec', 'ps', 'mat', 'tor'])
    expect(roadmap.steps.filter((step) => step.essential).map((step) => step.id)).toEqual(['tor'])
    expect(roadmap.edges).toEqual([
      ['pyth', 'vec'],
      ['vec', 'ps'],
      ['vec', 'mat'],
      ['ps', 'tor'],
      ['mat', 'tor'],
    ])
  })

  it('joins the courses of the sector, the function and the post, without repeating one', () => {
    const roadmap = careerRoadmap({
      choices: [choice(['fia']), choice(['tor', 'plan'], ['RDM']), choice(['plan'], ['RDM'])],
      targetRank: null,
      courses: COURSES,
    })
    expect(roadmap.steps.map((step) => step.id)).toEqual([
      'pyth',
      'vec',
      'ps',
      'mat',
      'tor',
      'fia',
      'plan',
    ])
    expect(roadmap.upcoming).toEqual(['RDM'])
  })

  it('replaces an essential course above the year of the post by its prerequisites', () => {
    const roadmap = careerRoadmap({
      choices: [choice(['tor', 'plan'])],
      targetRank: 3,
      courses: COURSES,
    })
    expect(roadmap.steps.map((step) => step.id)).toEqual(['pyth', 'vec', 'ps', 'mat', 'plan'])
    expect(roadmap.steps.filter((step) => step.essential).map((step) => step.id)).toEqual([
      'ps',
      'mat',
      'plan',
    ])
  })

  it('goes down as many years as needed', () => {
    const roadmap = careerRoadmap({ choices: [choice(['tor'])], targetRank: 1, courses: COURSES })
    expect(roadmap.steps.filter((step) => step.essential).map((step) => step.id)).toEqual(['vec'])
  })

  it('ignores a course that is not published', () => {
    const roadmap = careerRoadmap({
      choices: [choice(['gone', 'pyth'])],
      targetRank: null,
      courses: COURSES,
    })
    expect(roadmap.steps.map((step) => step.id)).toEqual(['pyth'])
  })

  it('survives a loop of prerequisites', () => {
    const loop = { a: course('A', 1, ['b']), b: course('B', 1, ['a']) }
    const roadmap = careerRoadmap({ choices: [choice(['a'])], targetRank: null, courses: loop })
    expect(roadmap.steps.map((step) => step.id).sort()).toEqual(['a', 'b'])
  })
})
