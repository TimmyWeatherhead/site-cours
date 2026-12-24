/** The courses that help with a project, at the first phase where each one is of use. */
import type { DocumentMap, HelpfulCourse } from '../domain/documentMap.ts'
import type { DocumentLine, ProjectView } from './projectView.ts'

export interface CourseUse {
  readonly course: HelpfulCourse
  /** Documents of this project that the course helps to write. */
  readonly lines: readonly DocumentLine[]
}

export interface PhaseCourses {
  readonly id: string
  readonly name: string
  readonly courses: readonly CourseUse[]
}

/** `isPublished` keeps out a course that the site no longer has. */
export function coursesByPhase(
  map: DocumentMap,
  view: ProjectView,
  isPublished: (id: string) => boolean,
): PhaseCourses[] {
  const uses = map.courses
    .filter((course) => isPublished(course.id))
    .map((course) => ({
      course,
      lines: view.lines.filter((line) => line.document.courses.includes(course.id)),
    }))
  return view.phases
    .map(({ id, name }) => ({
      id,
      name,
      courses: uses.filter(({ lines }) => lines[0]?.document.phase === id),
    }))
    .filter((phase) => phase.courses.length > 0)
}
