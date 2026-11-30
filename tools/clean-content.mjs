/**
 * Cleans and checks the Markdown courses of a content directory.
 *
 *   node tools/clean-content.mjs <content-dir>            dry run: report only
 *   node tools/clean-content.mjs <content-dir> --write    rewrite files in place
 *   node tools/clean-content.mjs <content-dir> --check    exit 1 if anything is left to fix
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { cleanMarkdown, extractLocalImages, lintMarkdown } from './lib/clean-markdown.mjs'

const STAT_LABELS = {
  tableOfContents: 'removed the hand-written table of contents',
  divMarkers: 'removed stray ":::" lines',
  unescaped: 'unescaped characters',
  fences: 'normalized code fences',
  headingsRenumbered: 'removed manual heading numbers',
  headingsDemoted: 'adjusted heading levels',
}

function* findCourses(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const path = join(directory, entry.name)
    const name = entry.name.toLowerCase()
    if (entry.isDirectory()) yield* findCourses(path)
    else if (name.endsWith('.md') && name !== 'readme.md') yield path
  }
}

function missingImages(file, text) {
  return extractLocalImages(text)
    .filter(({ source }) => {
      const clean = decodeURI(source.split(/[?#]/)[0] ?? '')
      return !existsSync(resolve(dirname(file), clean))
    })
    .map(({ line, source }) => ({
      line,
      severity: 'error',
      code: 'image-missing',
      message: `Image not found: ${source}`,
    }))
}

const args = process.argv.slice(2)
const flags = new Set(args.filter((arg) => arg.startsWith('--')))
const [root] = args.filter((arg) => !arg.startsWith('--'))
const write = flags.has('--write')
const check = flags.has('--check')

if (
  !root ||
  (write && check) ||
  [...flags].some((flag) => !['--write', '--check'].includes(flag))
) {
  console.error('Usage: node tools/clean-content.mjs <content-dir> [--write | --check]')
  process.exit(2)
}
if (!existsSync(root)) {
  console.error(`Directory not found: ${root}`)
  process.exit(2)
}

let filesToFix = 0
let errors = 0
let warnings = 0
let courses = 0

for (const file of findCourses(root)) {
  courses++
  const original = readFileSync(file, 'utf8')
  if (original.includes('\uFFFD')) {
    errors++
    console.log(`\n${relative(root, file)}: skipped`)
    console.log(
      '  [error] The file is not valid UTF-8 (accents would be destroyed). Re-save it as UTF-8.',
    )
    continue
  }
  const result = cleanMarkdown(original)
  const issues = [...lintMarkdown(result.text), ...missingImages(file, result.text)].sort(
    (a, b) => a.line - b.line,
  )
  const changes = Object.entries(result.stats).filter(([, count]) => count > 0)

  if (result.changed) {
    filesToFix++
    if (write) writeFileSync(file, result.text)
  }
  errors += issues.filter((issue) => issue.severity === 'error').length
  warnings += issues.filter((issue) => issue.severity === 'warning').length

  const status = result.changed ? (write ? 'cleaned' : 'needs cleaning') : 'clean'
  console.log(`\n${relative(root, file)}: ${status}`)
  for (const [key, count] of changes) console.log(`  - ${STAT_LABELS[key]} (${count})`)
  for (const issue of issues) {
    console.log(`  line ${issue.line} [${issue.severity}] ${issue.message}`)
  }
}

console.log(
  `\n${courses} course(s): ${filesToFix} to clean, ${errors} error(s), ${warnings} warning(s).`,
)
if (!write && !check && filesToFix > 0) console.log('Run again with --write to apply the cleaning.')
if (check && (filesToFix > 0 || errors > 0)) process.exit(1)
