/**
 * Builds the content of the site from the course directory.
 *
 *   node tools/build-content.ts <course directory> [output directory] [--strict]
 *
 * The output directory (default `public/content`) is emptied, then filled
 * with catalog.json, courses/, media/ and version.json (the publication, read
 * by the installed application to announce what is new). The report is printed in French and
 * written to `build-report.json` in the current directory (the site root).
 *
 * The paces of reading and the time to think come from config/site.json, the
 * global settings of the site (next to this tool's folder); an invalid file
 * stops the build with the exit code 2.
 *
 * Exit code: 0 even with warnings, since an imperfect course still appears;
 * with `--strict`, 1 as soon as there is an error or a warning. 2 when the
 * arguments are wrong. Node runs this TypeScript file directly, so every
 * relative import names its `.ts` file.
 */
import { execFileSync } from 'node:child_process'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'
import { SECRET_RULES_FILE, secretRulesOf } from '../src/config/application/configFolder.ts'
import { findSecrets } from '../src/config/domain/secretScan.ts'
import { buildContent } from '../src/catalog/application/buildContent.ts'
import {
  BUILD_REPORT_FILE,
  createBuildReport,
  formatBuildReport,
} from '../src/catalog/application/buildReport.ts'
import { CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import { createFsContentWriter } from '../src/catalog/infrastructure/build/fsContentWriter.ts'
import { createFsCourseSource } from '../src/catalog/infrastructure/build/fsCourseSource.ts'
import { createMarkdownItRenderer } from '../src/catalog/infrastructure/build/markdownItRenderer.ts'
import { fillLinkLayersIn } from '../src/catalog/infrastructure/build/diagramLinkFiles.ts'
import type { DiagramLink } from '../src/catalog/infrastructure/build/diagramLinkLayer.ts'
import { drawDiagrams } from '../src/catalog/infrastructure/build/mermaidDiagrams.ts'

const DEFAULT_OUTPUT = `public/${CONTENT_FOLDER}`
const STRICT_OPTION = '--strict'
/** Fails the build when the text of a diagram is not centred in its shape. */
const CHECK_DIAGRAMS_OPTION = '--check-diagrams'

const options = process.argv.slice(2)
const strict = options.includes(STRICT_OPTION)
const [contentArgument, outputArgument = DEFAULT_OUTPUT] = options.filter(
  (option) => !option.startsWith('--'),
)
if (contentArgument === undefined) {
  console.error(
    'Usage : node tools/build-content.ts <dossier des cours> [dossier de sortie] [--strict]',
  )
  process.exit(2)
}
const contentRoot = resolve(contentArgument)
const outputRoot = resolve(outputArgument)
const contentFromOutput = relative(outputRoot, contentRoot)
if (!contentFromOutput.startsWith('..') && !isAbsolute(contentFromOutput)) {
  console.error('Le dossier de sortie ne peut pas contenir le dossier des cours.')
  process.exit(2)
}

const configFile = fileURLToPath(new URL(`../${SITE_CONFIG_FILE}`, import.meta.url))
const settings = readSiteConfig(await readFile(configFile, 'utf8'))
if (settings.problems.length > 0) {
  console.error(`${SITE_CONFIG_FILE} : ${settings.problems.join(' ; ')}`)
  process.exit(2)
}

// A prompt of prompts.md that holds a secret is never published (config/secret-patterns.json).
const secretRulesPath = fileURLToPath(new URL(`../${SECRET_RULES_FILE}`, import.meta.url))
const secretRules = secretRulesOf({
  path: SECRET_RULES_FILE,
  text: await readFile(secretRulesPath, 'utf8'),
})
if (secretRules === undefined) {
  console.error(`${SECRET_RULES_FILE} : règles des secrets illisibles (npm run check:config).`)
  process.exit(2)
}

/**
 * The code of the site being built, for version.json (« Nouveautés »): its last
 * commit and date. Outside a Git clone, a fixed name, so nothing is announced.
 */
const UNKNOWN_COMMIT = 'inconnu'
function siteCommit(): { commit: string; date: string | null } {
  try {
    const [commit, date] = execFileSync('git', ['log', '-1', '--format=%H%n%cI'], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
    return { commit: commit || UNKNOWN_COMMIT, date: date || null }
  } catch {
    return { commit: UNKNOWN_COMMIT, date: null }
  }
}

await rm(outputRoot, { recursive: true, force: true })
const diagrams = new Map<string, string>()
const diagramLinks = new Map<string, readonly DiagramLink[]>()
const { catalog, warnings } = await buildContent({
  source: createFsCourseSource(contentRoot),
  renderer: createMarkdownItRenderer(diagrams, diagramLinks),
  writer: createFsContentWriter(contentRoot, outputRoot),
  generatedAt: new Date().toISOString(),
  reading: settings.config.reading,
  site: siteCommit(),
  findSecrets: (text) =>
    findSecrets(secretRules, 'prompts.md', text).map(
      ({ line, reason }) => `ligne ${line}, ${reason}`,
    ),
})

const report = createBuildReport(catalog, warnings)
await writeFile(resolve(BUILD_REPORT_FILE), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
console.log(formatBuildReport(report))

// The Mermaid diagrams, drawn once the courses are written (point 2).
const linkLayers = new Map<string, string>()
const drawn = await drawDiagrams(diagrams, outputRoot, diagramLinks, linkLayers)
// The clickable boxes of the diagrams, laid over their images.
await fillLinkLayersIn(outputRoot, linkLayers)
if (drawn === 'unavailable') {
  console.warn(
    `Schémas Mermaid : ${diagrams.size} non dessinés, aucun Chrome trouvé (variable CHROME_PATH). Les pages montrent leur code.`,
  )
} else if (diagrams.size > 0) {
  const unreadable = drawn.filter((problem) => problem.kind === 'unreadable')
  console.log(`Schémas Mermaid : ${diagrams.size - unreadable.length} dessinés.`)
  for (const problem of drawn) {
    const what = problem.kind === 'unreadable' ? 'illisible' : 'mal centré'
    console.warn(`Schéma ${problem.id} ${what} : ${problem.message.split('\n')[0]}`)
  }
  if (
    options.includes(CHECK_DIAGRAMS_OPTION) &&
    drawn.some((problem) => problem.kind === 'off-centre')
  ) {
    console.error(
      `Option ${CHECK_DIAGRAMS_OPTION} : un texte de schéma n'est pas centré dans sa forme.`,
    )
    process.exit(1)
  }
}
if (strict && report.problems.length > 0) {
  console.error(`Option ${STRICT_OPTION} : le build échoue tant qu'il reste des problèmes.`)
  process.exit(1)
}
