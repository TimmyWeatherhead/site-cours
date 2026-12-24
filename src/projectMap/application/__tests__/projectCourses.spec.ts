import { describe, expect, it } from 'vitest'
import { coursesByPhase } from '../projectCourses.ts'
import { projectView } from '../projectView.ts'
import { smallProjectMap } from './smallProjectMap.ts'

const COURSE = 'conception/besoin/bete-a-cornes'

describe('project courses', () => {
  it('puts a published course at the first phase where it helps', () => {
    const phases = coursesByPhase(
      smallProjectMap,
      projectView(smallProjectMap, {}),
      (id) => id === COURSE,
    )
    expect(phases.map(({ id }) => id)).toEqual(['need'])
    expect(phases[0]?.courses.map(({ course }) => course.id)).toEqual([COURSE])
    expect(phases[0]?.courses[0]?.lines.map(({ number }) => number)).toEqual([1])
  })

  it('counts only the documents of this project', () => {
    const map = {
      ...smallProjectMap,
      documents: smallProjectMap.documents.map((document) => ({ ...document, courses: [COURSE] })),
    }
    const [phase] = coursesByPhase(map, projectView(map, {}), () => true)
    expect(phase?.courses[0]?.lines).toHaveLength(2)
  })
})
