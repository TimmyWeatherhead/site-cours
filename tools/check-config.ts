/**
 * Checks the global settings of the site and refuses secrets.
 *
 *   node tools/check-config.ts
 *
 * Every file of config/ must be valid (src/config/application/configFolder.ts),
 * and no file of the repository known to Git may hold a token or a key: they
 * live in the secrets of GitHub. Run by `npm run check` (before each commit
 * and in the CI). Exit code 1 with the list of problems.
 */
import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import {
  checkConfigFolder,
  SECRET_RULES_FILE,
  secretProblems,
  secretRulesOf,
  type TextFile,
} from '../src/config/application/configFolder.ts'

const CONFIG_FOLDER = 'config'
const BINARY_MARK = '\0'

const configFiles: TextFile[] = await Promise.all(
  (await readdir(CONFIG_FOLDER)).map(async (name) => {
    const path = `${CONFIG_FOLDER}/${name}`
    return { path, text: await readFile(path, 'utf8') }
  }),
)
const problems = checkConfigFolder(configFiles)

const rulesFile = configFiles.find(({ path }) => path === SECRET_RULES_FILE)
const rules = rulesFile && secretRulesOf(rulesFile)
if (rules) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split(BINARY_MARK)
    .filter((path) => path !== '' && !path.startsWith(`${CONFIG_FOLDER}/`))
  for (const path of tracked) {
    const text = await readFile(path, 'utf8').catch(() => BINARY_MARK)
    if (!text.includes(BINARY_MARK)) problems.push(...secretProblems(rules, { path, text }))
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log('Réglages valides, aucun secret dans le dépôt.')
