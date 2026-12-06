/**
 * Adapter: once the diagrams are drawn, puts the link layer of each one into
 * the pages written under the output folder (diagramLinkLayer.ts), and
 * removes the marks of those that could not be drawn.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fillLinkLayers, linkLayerPlaceholder } from './diagramLinkLayer.ts'

const MARK_START = linkLayerPlaceholder('').slice(0, -3)

export async function fillLinkLayersIn(
  outputRoot: string,
  layers: ReadonlyMap<string, string>,
): Promise<number> {
  let pages = 0
  const entries = await readdir(outputRoot, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue
    const path = join(entry.parentPath, entry.name)
    const page = await readFile(path, 'utf8')
    if (!page.includes(MARK_START)) continue
    await writeFile(path, fillLinkLayers(page, layers), 'utf8')
    pages += 1
  }
  return pages
}
