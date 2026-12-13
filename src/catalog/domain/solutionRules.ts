/**
 * Conventions of the courses for the solution of an exercise, the only
 * place where these words live. In a course, a paragraph made only of the
 * label in bold (`**Solution**`) opens the solution, which runs to the next
 * heading. On screen it is folded like a part of code in an editor
 * (proposal I chosen by Timmy on 2026-12-13); on paper it is printed.
 */

/** The labels a course writes alone in bold to open a solution. */
export const SOLUTION_LABELS: readonly string[] = ['Solution', 'Solution.']

/** Name shown in the fold, in the « code » font of the site. */
export const SOLUTION_NAME = 'solution'

/** Said in the open fold: a click folds the solution again. */
export const FOLD_AGAIN = 'replier'

/** Words of the folded state, after the number of lines. */
export const FOLDED_LINE = { one: 'ligne repliée', many: 'lignes repliées' } as const

/**
 * Choice put once under the section of the exercises (proposal E added by
 * Timmy): « solutions : masquées / visibles » folds or opens them all.
 */
export const SOLUTIONS_CHOICE = {
  label: 'solutions',
  hidden: 'masquées',
  shown: 'visibles',
} as const
