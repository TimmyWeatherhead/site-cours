/**
 * The revision sheets of a career (asked by Timmy on 2026-12-20): under a
 * roadmap, the tips of the subjects and school years it goes through, and
 * the one-page memos of its courses. Both are pages of the `tips/` folders:
 * a memo is named after its course, « memo-<course file name> ».
 */
import type { RoadmapStep } from './careerRoadmap.ts'

const MEMO_PREFIX = 'memo-'

export interface RevisionSheet {
  readonly id: string
  readonly title: string
  readonly subject: string
  readonly gradeRank: number | null
}

export interface CareerSheets {
  readonly tips: readonly RevisionSheet[]
  readonly memos: readonly RevisionSheet[]
}

function slugOf(id: string): string {
  return id.slice(id.lastIndexOf('/') + 1)
}

/** The sheets useful to the roadmap: tips subject by subject, easiest year first; memos in the order of the courses. */
export function careerSheets(
  steps: readonly Pick<RoadmapStep, 'id' | 'subject' | 'gradeRank'>[],
  sheets: readonly RevisionSheet[],
): CareerSheets {
  const isMemo = (sheet: RevisionSheet) => slugOf(sheet.id).startsWith(MEMO_PREFIX)
  const subjects = [...new Set(sheets.map((sheet) => sheet.subject))]
  const tips = sheets
    .filter(
      (sheet) =>
        !isMemo(sheet) &&
        steps.some((step) => step.subject === sheet.subject && step.gradeRank === sheet.gradeRank),
    )
    .sort(
      (a, b) =>
        subjects.indexOf(a.subject) - subjects.indexOf(b.subject) ||
        (a.gradeRank ?? Infinity) - (b.gradeRank ?? Infinity),
    )
  return {
    tips,
    memos: steps.flatMap((step) =>
      sheets.filter(
        (sheet) =>
          sheet.subject === step.subject && slugOf(sheet.id) === MEMO_PREFIX + slugOf(step.id),
      ),
    ),
  }
}
