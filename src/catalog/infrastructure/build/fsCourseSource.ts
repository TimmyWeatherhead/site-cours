/**
 * Adapter: reads the content directory on disk (the clone of the course
 * repository). Hidden folders and files (`.git`, `.github`) are skipped.
 */
import { access, readFile, readdir } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import type { CourseSource } from '../../application/ports/courseSource.ts'

export function createFsCourseSource(root: string): CourseSource {
  return {
    async listFiles() {
      const entries = await readdir(root, { recursive: true, withFileTypes: true })
      return entries
        .filter((entry) => entry.isFile())
        .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
        .filter((path) => !path.split('/').some((part) => part.startsWith('.')))
    },
    readText: (path) => readFile(join(root, path), 'utf8'),
    exists: (path) =>
      access(join(root, path)).then(
        () => true,
        () => false,
      ),
  }
}
