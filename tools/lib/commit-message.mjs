// Commit message rules of the project: a Conventional Commits header, and the
// repository owner as the only author (no co-author or session trailer).

export const TYPES = [
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'perf',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
]
const HEADER = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: \\S.{0,71}$`)
const GIT_HEADER = /^(Merge |Revert "|fixup! |squash! )/
const FOREIGN_AUTHOR = /^(co-authored-by|claude-session):/im

/** The codes of the rules a commit message breaks: 'header', 'co-author'. */
export function commitMessageProblems(message) {
  const header = (message.split(/\r?\n/)[0] ?? '').trim()
  const problems = []
  if (!GIT_HEADER.test(header) && !HEADER.test(header)) problems.push('header')
  if (FOREIGN_AUTHOR.test(message)) problems.push('co-author')
  return problems
}
