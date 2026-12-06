/**
 * Refuses a pull request that changes a file reserved to the admin
 * (.github/CODEOWNERS: config/, .github/) unless an owner opened it.
 *
 *   node tools/check-owners.ts <base-ref> <author of the pull request>
 *
 * The owners are read on the base branch, never in the pull request: a
 * pull request cannot name itself the owner. Run by ci.yml on each pull
 * request; the admin can still merge (the rule of the branch lets him pass).
 */
import { execFileSync } from 'node:child_process'
import { ownerProblems, readCodeOwners } from '../src/config/domain/codeOwners.ts'

const CODEOWNERS = '.github/CODEOWNERS'
const [base, author] = process.argv.slice(2)
if (!base || !author) {
  console.error('Usage: node tools/check-owners.ts <base-ref> <author>')
  process.exit(2)
}

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' })
const rules = readCodeOwners(git('show', `${base}:${CODEOWNERS}`))
const changed = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean)
const problems = ownerProblems(rules, changed, author)

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log('Fichiers réservés : rien à signaler.')
