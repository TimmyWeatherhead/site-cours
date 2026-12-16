/**
 * Which entries of the side menu are unfolded (asked by Timmy on 2026-12-16).
 *
 * - The menu unfolds on the page being read: its subject and its chapter.
 * - It also unfolds the last branch the visitor unfolded, kept between two
 *   visits (only that one: the others are forgotten when the page closes).
 * - It unfolds one level at a time: opening a subject shows its chapters
 *   folded, and folding an entry folds every level under it.
 *
 * A branch is the path of a foldable entry from the top of the menu, one
 * segment per level. Pure rules here; keeping the last branch is the job of
 * a MenuFoldingStore (application).
 */

/** Path of a foldable entry: its subject first, then each level under it. */
export type MenuBranch = readonly string[]

export interface MenuFolding {
  /** Keys of the unfolded entries (branchKey). */
  readonly open: ReadonlySet<string>
  /** Last branch the visitor unfolded, empty if none. */
  readonly lastUnfolded: MenuBranch
}

/** Raised when the saved format changes: an older save is then read as empty. */
export const MENU_FOLDING_FORMAT_VERSION = 1

const SEGMENT_SEPARATOR = '/'
const NO_BRANCH: MenuBranch = []

export function subjectBranch(subjectId: string): MenuBranch {
  return [`subject:${subjectId}`]
}

export function chapterBranch(subjectId: string, chapterId: string): MenuBranch {
  return [...subjectBranch(subjectId), `chapter:${chapterId}`]
}

/** « Tous les cours » of a subject. */
export function allCoursesBranch(subjectId: string): MenuBranch {
  return [...subjectBranch(subjectId), 'all-courses']
}

/** A school year inside « Tous les cours ». */
export function gradeBranch(subjectId: string, gradeId: string): MenuBranch {
  return [...allCoursesBranch(subjectId), `grade:${gradeId}`]
}

export function branchKey(branch: MenuBranch): string {
  return branch.join(SEGMENT_SEPARATOR)
}

/** The branch and every entry above it, top first. */
function withAncestors(branch: MenuBranch): string[] {
  return branch.map((_, index) => branchKey(branch.slice(0, index + 1)))
}

function isWithin(branch: MenuBranch, ancestor: MenuBranch): boolean {
  return (
    ancestor.length > 0 &&
    branch.length >= ancestor.length &&
    ancestor.every((segment, index) => branch[index] === segment)
  )
}

/** Folding when the menu appears: the page being read, then the last branch unfolded. */
export function foldingOnArrival(
  current: MenuBranch | undefined,
  lastUnfolded: MenuBranch,
): MenuFolding {
  return {
    open: new Set([...withAncestors(current ?? NO_BRANCH), ...withAncestors(lastUnfolded)]),
    lastUnfolded,
  }
}

export function isOpen(folding: MenuFolding, branch: MenuBranch): boolean {
  return folding.open.has(branchKey(branch))
}

/** The visitor unfolds an entry: one level more, remembered as the last one. */
export function unfoldBranch(folding: MenuFolding, branch: MenuBranch): MenuFolding {
  return { open: new Set([...folding.open, ...withAncestors(branch)]), lastUnfolded: branch }
}

/** The visitor folds an entry: every level under it folds too. */
export function foldBranch(folding: MenuFolding, branch: MenuBranch): MenuFolding {
  const key = branchKey(branch)
  const open = [...folding.open].filter(
    (other) => other !== key && !other.startsWith(key + SEGMENT_SEPARATOR),
  )
  const lastUnfolded = isWithin(folding.lastUnfolded, branch)
    ? branch.slice(0, -1)
    : folding.lastUnfolded
  return { open: new Set(open), lastUnfolded }
}

/** Another page is opened: its branch unfolds, the last branch unfolded stays the same. */
export function revealBranch(folding: MenuFolding, branch: MenuBranch | undefined): MenuFolding {
  if (branch === undefined) return folding
  return {
    open: new Set([...folding.open, ...withAncestors(branch)]),
    lastUnfolded: folding.lastUnfolded,
  }
}

export function serializeLastUnfolded(branch: MenuBranch): string {
  return JSON.stringify({ version: MENU_FOLDING_FORMAT_VERSION, branch })
}

export function parseLastUnfolded(text: string | null): MenuBranch {
  if (text === null) return NO_BRANCH
  let saved: unknown
  try {
    saved = JSON.parse(text)
  } catch {
    return NO_BRANCH
  }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return NO_BRANCH
  const { version, branch } = saved as Record<string, unknown>
  if (version !== MENU_FOLDING_FORMAT_VERSION || !Array.isArray(branch)) return NO_BRANCH
  return branch.every((segment) => typeof segment === 'string') ? (branch as string[]) : NO_BRANCH
}
