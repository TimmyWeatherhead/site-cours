/**
 * Builds the content of the site from the course directory.
 *
 *   node tools/build-content.ts <course directory> [output directory]
 *
 * The output directory (default `public/content`) is emptied, then filled
 * with catalog.json, courses/ and media/. Node runs this TypeScript file
 * directly, so every relative import names its `.ts` file.
 */
import { rm } from 'node:fs/promises'
import { isAbsolute, relative, resolve } from 'node:path'
import { buildContent } from '../src/catalog/application/buildContent.ts'
import { createFsContentWriter } from '../src/catalog/infrastructure/build/fsContentWriter.ts'
import { createFsCourseSource } from '../src/catalog/infrastructure/build/fsCourseSource.ts'
import { createMarkdownItRenderer } from '../src/catalog/infrastructure/build/markdownItRenderer.ts'

const DEFAULT_OUTPUT = 'public/content'

const [contentArgument, outputArgument = DEFAULT_OUTPUT] = process.argv.slice(2)
if (contentArgument === undefined) {
  console.error('Usage : node tools/build-content.ts <dossier des cours> [dossier de sortie]')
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

const courseCount = catalog.subjects
  .flatMap((subject) => subject.chapters)
  .reduce((count, chapter) => count + chapter.courses.length, 0)
console.log(`${courseCount} cours publiés, ${warnings.length} avertissements.`)
