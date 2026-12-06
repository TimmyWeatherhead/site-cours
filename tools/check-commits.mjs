// Checks every commit after a base (a pull request's commits) against the
// commit message rules. Usage: node tools/check-commits.mjs <base-ref>
import { execFileSync } from 'node:child_process'
import { commitMessageProblems } from './lib/commit-message.mjs'

const base = process.argv[2]
if (!base) {
  console.error('Usage: node tools/check-commits.mjs <base-ref>')
  process.exit(2)
}

const RECORD = '\x1e'
const FIELD = '\x1f'
const log = execFileSync('git', ['log', `--format=%h${FIELD}%B${RECORD}`, `${base}..HEAD`], {
  encoding: 'utf8',
})
const failures = log
  .split(RECORD)
  .map((record) => record.trim())
  .filter(Boolean)
  .map((record) => {
    const [hash = '', message = ''] = record.split(FIELD)
    return { hash, header: message.split('\n')[0], problems: commitMessageProblems(message) }
  })
  .filter(({ problems }) => problems.length > 0)

for (const { hash, header, problems } of failures)
  console.error(`${hash} "${header}": ${problems.join(', ')}`)
if (failures.length > 0) {
  console.error('\nSee tools/lib/commit-message.mjs: Conventional Commits, no co-author.')
  process.exit(1)
}
