// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fillLinkLayersIn } from '../diagramLinkFiles.ts'
import { linkLayerPlaceholder } from '../diagramLinkLayer.ts'

describe('link layers written into the pages', () => {
  it('fills the pages that hold a mark, in every folder, and leaves the others untouched', async () => {
    const root = await mkdtemp(join(tmpdir(), 'links-'))
    try {
      await mkdir(join(root, 'courses', 'maths'), { recursive: true })
      const marked = join(root, 'courses', 'maths', 'parcours.json')
      const plain = join(root, 'catalog.json')
      await writeFile(marked, JSON.stringify({ html: `<div>${linkLayerPlaceholder('abc')}</div>` }))
      await writeFile(plain, '{"html":"<p>x</p>"}')
      const pages = await fillLinkLayersIn(
        root,
        new Map([['abc', '<svg class="diagram-links"></svg>']]),
      )
      expect(pages).toBe(1)
      expect(JSON.parse(await readFile(marked, 'utf8')).html).toBe(
        '<div><svg class="diagram-links"></svg></div>',
      )
      expect(await readFile(plain, 'utf8')).toBe('{"html":"<p>x</p>"}')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
