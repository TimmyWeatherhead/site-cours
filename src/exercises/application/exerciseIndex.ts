/**
 * `exercises.json`: the exercises a training session can draw, listed by the
 * build. Only their place, name and difficulty: the text is read in the file
 * of the course, so nothing is written twice. An exercise that leans on
 * another one, or on the example of its course, is left out.
 */
import {
  exerciseName,
  isExerciseTitle,
  leansOnTheCourse,
  readExercise,
} from '../domain/exerciseText.ts'

/** File of the content folder that lists the exercises. */
export const EXERCISE_INDEX_FILE = 'exercises.json'

/** Changes when the format changes in a way an already deployed site could not read. */
export const EXERCISE_INDEX_VERSION = 1

export interface ExerciseEntryDocument {
  /** Anchor of the title of the exercise in its course. */
  readonly anchor: string
  readonly name: string
  /** From 1 to 5; null when the course gives none. */
  readonly difficulty: number | null
}

export interface CourseExercisesDocument {
  /** Course id. */
  readonly id: string
  readonly exercises: readonly ExerciseEntryDocument[]
}

export interface ExerciseIndexDocument {
  readonly schemaVersion: number
  /** Courses with at least one exercise. */
  readonly courses: readonly CourseExercisesDocument[]
}

export function toExerciseIndexDocument(
  courses: readonly CourseExercisesDocument[],
): ExerciseIndexDocument {
  return {
    schemaVersion: EXERCISE_INDEX_VERSION,
    courses: courses.filter(({ exercises }) => exercises.length > 0),
  }
}

/** The exercises of a rendered course that can be done on their own. */
export function listExercises(rendered: {
  readonly toc: readonly { readonly anchor: string; readonly text: string }[]
  readonly html: string
}): readonly ExerciseEntryDocument[] {
  return rendered.toc.flatMap(({ anchor, text }) => {
    if (!isExerciseTitle(text)) return []
    const exercise = readExercise(rendered.html, anchor)
    if (exercise === undefined || leansOnTheCourse(exercise.statement)) return []
    return [{ anchor, name: exerciseName(text), difficulty: exercise.difficulty }]
  })
}

/** Lists the exercises while the build renders the courses, then gives the file to write. */
export function createExerciseIndexer() {
  const courses: CourseExercisesDocument[] = []
  return {
    file: EXERCISE_INDEX_FILE,
    readCourse(id: string, rendered: Parameters<typeof listExercises>[0]): void {
      courses.push({ id, exercises: listExercises(rendered) })
    },
    document: (): ExerciseIndexDocument => toExerciseIndexDocument(courses),
  }
}

/** An exercise with its course, as the pages show it. */
export interface PublishedExercise {
  /** `<course id>#<anchor>`: also the end of its address in the course. */
  readonly id: string
  readonly name: string
  readonly difficulty: number | null
  readonly courseId: string
  readonly courseTitle: string
  /** Path of the course file, relative to catalog.json. */
  readonly contentPath: string
  readonly anchor: string
  readonly subjectId: string
  readonly gradeId: string | null
}

/** What the exercises need of the catalog of the site. */
export interface PublishedCourses {
  readonly subjects: readonly {
    readonly id: string
    readonly chapters: readonly {
      readonly courses: readonly {
        readonly id: string
        readonly title: string
        readonly contentPath: string
        readonly grade?: string | null
      }[]
    }[]
  }[]
}

/** The exercises of the courses the catalog still publishes. */
export function publishedExercises(
  catalog: PublishedCourses,
  index: ExerciseIndexDocument,
): readonly PublishedExercise[] {
  const byCourse = new Map(index.courses.map(({ id, exercises }) => [id, exercises]))
  return catalog.subjects.flatMap((subject) =>
    subject.chapters.flatMap((chapter) =>
      chapter.courses.flatMap((course) =>
        (byCourse.get(course.id) ?? []).map(({ anchor, name, difficulty }) => ({
          id: `${course.id}#${anchor}`,
          name,
          difficulty,
          courseId: course.id,
          courseTitle: course.title,
          contentPath: course.contentPath,
          anchor,
          subjectId: subject.id,
          gradeId: course.grade ?? null,
        })),
      ),
    ),
  )
}

/** The exercises of each course to read before another one, in the order the author wrote them. */
export function exercisesByCourse(
  exercises: readonly PublishedExercise[],
  courseIds: readonly string[],
): readonly (readonly PublishedExercise[])[] {
  return [...new Set(courseIds)].map((id) => exercises.filter(({ courseId }) => courseId === id))
}

/** What the visitor asks of a session; null: any. */
export interface TrainingChoice {
  readonly gradeId: string | null
  readonly subjectId: string | null
  /** An exercise without difficulty comes only when any is asked. */
  readonly difficulty: number | null
}

export function matchingExercises(
  exercises: readonly PublishedExercise[],
  { gradeId, subjectId, difficulty }: TrainingChoice,
): readonly PublishedExercise[] {
  return exercises.filter(
    (exercise) =>
      (gradeId === null || exercise.gradeId === gradeId) &&
      (subjectId === null || exercise.subjectId === subjectId) &&
      (difficulty === null || exercise.difficulty === difficulty),
  )
}
