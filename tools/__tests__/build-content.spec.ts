// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFsCourseSource } from '../../src/catalog/infrastructure/build/fsCourseSource.ts'

const fixture = fileURLToPath(new URL('./fixtures/cours', import.meta.url))
const script = fileURLToPath(new URL('../build-content.ts', import.meta.url))

async function listOutput(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort()
}

describe('createFsCourseSource', () => {
  it('lists files with / separators and skips hidden folders', async () => {
    const files = await createFsCourseSource(fixture).listFiles()
    expect([...files].sort()).toEqual([
      'README.md',
      'index.md',
      'informatique/index.md',
      'informatique/python/img/classe.svg',
      'informatique/python/index.md',
      'informatique/python/poo-avance.md',
      'informatique/python/poo.md',
    ])
  })

  it('tells whether a file exists', async () => {
    const source = createFsCourseSource(fixture)
    expect(await source.exists('informatique/python/img/classe.svg')).toBe(true)
    expect(await source.exists('informatique/python/img/absente.png')).toBe(false)
  })
})

describe('tools/build-content.ts', () => {
  let output: string
  beforeEach(async () => {
    output = await mkdtemp(join(tmpdir(), 'site-cours-'))
  })
  afterEach(async () => {
    await rm(output, { recursive: true, force: true })
  })

  it('runs with Node alone and writes the catalog, the courses and the images', async () => {
    const stdout = execFileSync(process.execPath, [script, fixture, output], { encoding: 'utf8' })

    expect(stdout).toBe('2 cours publiés, 2 avertissements.\n')
    expect(await listOutput(output)).toEqual([
      'catalog.json',
      'courses/informatique/python/poo-avance.json',
      'courses/informatique/python/poo.json',
      'media/informatique/python/classe.svg',
    ])
    const course = JSON.parse(
      await readFile(join(output, 'courses/informatique/python/poo.json'), 'utf8'),
    ) as { html: string }
    expect(course.html).toContain('src="media/informatique/python/classe.svg"')
    expect(course.html).toContain('href="/cours/informatique/python/poo-avance#heritage"')
  })

  it('empties the output directory first, so a removed course disappears', async () => {
    await mkdir(join(output, 'courses'))
    await writeFile(join(output, 'courses/supprime.json'), '{}')
    execFileSync(process.execPath, [script, fixture, output])
    expect(await listOutput(output)).not.toContain('courses/supprime.json')
  })

  it('refuses an output directory that contains the course directory', () => {
    expect(() =>
      execFileSync(process.execPath, [script, fixture, join(fixture, '..')], { stdio: 'pipe' }),
    ).toThrow(/ne peut pas contenir/)
  })
})
