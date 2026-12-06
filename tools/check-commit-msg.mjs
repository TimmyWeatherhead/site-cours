import { readFileSync } from 'node:fs'
import { TYPES, commitMessageProblems } from './lib/commit-message.mjs'

const EXPLANATIONS = {
  header: `Expected header (Conventional Commits):
  <type>(<optional-scope>): <description, 72 characters max>

Allowed types: ${TYPES.join(', ')}
Examples:
  feat(catalog): add course search
  fix(study): keep progress after reload`,
  'co-author': `The repository owner is the only author: remove the
Co-Authored-By and Claude-Session lines.`,
}

const messageFile = process.argv[2]
if (!messageFile) {
  console.error('Usage: node tools/check-commit-msg.mjs <commit-message-file>')
  process.exit(2)
}

const message = readFileSync(messageFile, 'utf8')
const problems = commitMessageProblems(message)
if (problems.length === 0) process.exit(0)

const header = (message.split(/\r?\n/)[0] ?? '').trim()
console.error(`Invalid commit message: "${header}"\n`)
for (const problem of problems) console.error(`${EXPLANATIONS[problem]}\n`)
process.exit(1)
