/**
 * Checks that the structure guide of the Cours repository still cites every
 * element of a course that the rendering of the site reads (asked by Timmy
 * on 2026-12-14: « crée et maintiens à jour » the document).
 *
 *   node tools/check-structure-guide.ts <course directory>
 *
 * Exit code: 0 when the guide is up to date, 1 when an element is missing
 * (each one is printed in French), 2 when the arguments are wrong or the
 * guide cannot be read.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { missingFromGuide, STRUCTURE_GUIDE_FILE } from '../src/catalog/domain/structureGuide.ts'
import { RENDERED_ELEMENTS } from '../src/catalog/infrastructure/build/renderedElements.ts'

const [courses] = process.argv.slice(2)
if (courses === undefined) {
  console.error('Usage : node tools/check-structure-guide.ts <dossier des cours>')
  process.exit(2)
}

let guide: string
try {
  guide = await readFile(join(courses, STRUCTURE_GUIDE_FILE), 'utf8')
} catch {
  console.error(`${STRUCTURE_GUIDE_FILE} est introuvable dans ${courses}`)
  process.exit(2)
}

const missing = missingFromGuide(guide, RENDERED_ELEMENTS)
for (const element of missing) {
  console.error(
    `${STRUCTURE_GUIDE_FILE} : « ${element} » est lu par le rendu du site, mais le document ne le cite pas`,
  )
}
if (missing.length > 0) process.exit(1)
console.log(`${STRUCTURE_GUIDE_FILE} : à jour (${RENDERED_ELEMENTS.length} éléments du rendu)`)
