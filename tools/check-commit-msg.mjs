import { readFileSync } from 'node:fs'

const TYPES = [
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
const IGNORED = /^(Merge |Revert "|fixup! |squash! )/

const messageFile = process.argv[2]
if (!messageFile) {
  console.error('Usage: node tools/check-commit-msg.mjs <commit-message-file>')
  process.exit(2)
}

const header = (readFileSync(messageFile, 'utf8').split(/\r?\n/)[0] ?? '').trim()

if (IGNORED.test(header) || HEADER.test(header)) process.exit(0)

console.error(`Invalid commit message: "${header}"

Expected format (Conventional Commits):
  <type>(<optional-scope>): <description, 72 characters max>

Allowed types: ${TYPES.join(', ')}
Examples:
  feat(catalog): add course search
  fix(study): keep progress after reload`)
process.exit(1)
