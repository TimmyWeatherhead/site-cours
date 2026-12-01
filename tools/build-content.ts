/**
 * Builds the content of the site from the course directory.
 *
 *   node tools/build-content.ts <course directory> [output directory] [--strict]
 *
 * The output directory (default `public/content`) is emptied, then filled
 * with catalog.json, courses/ and media/. The report is printed in French and
 * written to `build-report.json` in the current directory (the site root).
 *
 * Exit code: 0 even with warnings, since an imperfect course still appears;
 * with `--strict`, 1 as soon as there is an error or a warning. 2 when the
 * arguments are wrong. Node runs this TypeScript file directly, so every
 * relative import names its `.ts` file.
 */
import { rm, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve } from 'node:path'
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

const DEFAULT_OUTPUT = `public/${CONTENT_FOLDER}`
const STRICT_OPTION = '--strict'

const options = process.argv.slice(2)
const strict = options.includes(STRICT_OPTION)
const [contentArgument, outputArgument = DEFAULT_OUTPUT] = options.filter(
  (option) => option !== STRICT_OPTION,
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

await rm(outputRoot, { recursive: true, force: true })
const { catalog, warnings } = await buildContent({
  source: createFsCourseSource(contentRoot),
  renderer: createMarkdownItRenderer(),
  writer: createFsContentWriter(contentRoot, outputRoot),
  generatedAt: new Date().toISOString(),
})

const report = createBuildReport(catalog, warnings)
await writeFile(resolve(BUILD_REPORT_FILE), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
console.log(formatBuildReport(report))
if (strict && report.problems.length > 0) {
  console.error(`Option ${STRICT_OPTION} : le build échoue tant qu'il reste des problèmes.`)
  process.exit(1)
}
