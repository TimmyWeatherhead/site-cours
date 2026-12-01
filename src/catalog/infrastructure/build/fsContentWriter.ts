/**
 * Adapter: writes the content read by the site into a directory on disk,
 * creating the folders it needs.
 */
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ContentWriter } from '../../application/ports/contentWriter.ts'

export function createFsContentWriter(sourceRoot: string, outputRoot: string): ContentWriter {
  const prepare = async (path: string) => {
    const target = join(outputRoot, path)
    await mkdir(dirname(target), { recursive: true })
    return target
  }
  return {
    async writeJson(path, value) {
      await writeFile(await prepare(path), `${JSON.stringify(value)}\n`, 'utf8')
    },
    async copyFile(sourcePath, publishedPath) {
      await copyFile(join(sourceRoot, sourcePath), await prepare(publishedPath))
    },
  }
}
