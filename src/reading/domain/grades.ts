/**
 * School years at which a visitor can read the courses (reading levels,
 * 3ème to BAC+3), and the school year of one course.
 *
 * The scale is declared in the root `index.md` of the content directory
 * (`classes: [3ème, Seconde, Première, Terminale, BAC+1, BAC+2, BAC+3]`); the
 * code knows no year name. A course or a glossary entry names a year in any
 * spelling: names are compared after slugify (`BAC+1`, `bac+1` → `bac-1`).
 */
import type { FrontMatterValue } from '../../catalog/domain/frontMatter.ts'
import { slugify } from '../../catalog/domain/slug.ts'

export interface Grade {
  /** Slug of the name, e.g. `bac-1`. */
  readonly id: string
  /** Name as declared, e.g. `BAC+1`. */
  readonly name: string
  /** Position in the scale, 0 for the first year. */
  readonly rank: number
}

export interface GradeScale {
  readonly grades: readonly Grade[]
}

export type GradeWarningCode = 'invalid-grades' | 'duplicate-grade'

export interface GradeWarning {
  readonly code: GradeWarningCode
  readonly detail: string
}

/** Builds the scale from the `classes` field of the root `index.md`. */
export function createGradeScale(declared: FrontMatterValue | undefined): {
  scale: GradeScale
  warnings: GradeWarning[]
} {
  if (declared === undefined) return { scale: { grades: [] }, warnings: [] }
  if (typeof declared === 'number') {
    return {
      scale: { grades: [] },
      warnings: [{ code: 'invalid-grades', detail: String(declared) }],
    }
  }
  const grades: Grade[] = []
  const warnings: GradeWarning[] = []
  for (const name of typeof declared === 'string' ? [declared] : declared) {
    const id = slugify(name)
    if (id === '') warnings.push({ code: 'invalid-grades', detail: name })
    else if (grades.some((grade) => grade.id === id)) {
      warnings.push({ code: 'duplicate-grade', detail: name })
    } else grades.push({ id, name, rank: grades.length })
  }
  return { scale: { grades }, warnings }
}

/** The year of the scale written `name` in any spelling, if it exists. */
export function findGrade(scale: GradeScale, name: string): Grade | undefined {
  const id = slugify(name)
  return scale.grades.find((grade) => grade.id === id)
}
