// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const script = fileURLToPath(new URL('../apply-site-config.ts', import.meta.url))

describe('tools/apply-site-config.ts', () => {
  let work: string
  const site = () => join(work, 'dist')
  const run = () =>
    execFileSync(process.execPath, [script, site(), `--config=${join(work, 'site.json')}`], {
      cwd: work,
      encoding: 'utf8',
      stdio: 'pipe',
    })
  const write = async (config: string) => {
    await writeFile(join(work, 'site.json'), config)
    return run()
  }

  beforeEach(async () => {
    work = await mkdtemp(join(tmpdir(), 'site-config-'))
    await mkdir(join(site(), 'cours'), { recursive: true })
    await writeFile(join(site(), 'index.html'), 'accueil')
    await writeFile(join(site(), 'cours/poo.html'), 'cours')
    await writeFile(join(site(), 'maintenance.html'), 'en maintenance')
    await writeFile(join(site(), 'catalog.json'), '{}')
  })
  afterEach(async () => {
    await rm(work, { recursive: true, force: true })
  })

  it('leaves the site as built when maintenance is off', async () => {
    expect(await write('{"maintenance": false}')).toContain('site publié normalement')
    expect(await readFile(join(site(), 'cours/poo.html'), 'utf8')).toBe('cours')
  })

  it('shows the maintenance page at every address when maintenance is on', async () => {
    expect(await write('{"maintenance": true}')).toContain('2 pages remplacées')
    expect(await readFile(join(site(), 'index.html'), 'utf8')).toBe('en maintenance')
    expect(await readFile(join(site(), 'cours/poo.html'), 'utf8')).toBe('en maintenance')
    expect(await readFile(join(site(), 'catalog.json'), 'utf8')).toBe('{}')
  })

  it('marks every page so that it cannot be printed when printing is off', async () => {
    await writeFile(join(site(), 'cours/poo.html'), '<html lang="fr"><body>cours</body></html>')
    expect(await write('{"printing": false}')).toContain('impression désactivée')
    expect(await readFile(join(site(), 'cours/poo.html'), 'utf8')).toBe(
      '<html lang="fr" data-printing="off"><body>cours</body></html>',
    )
    expect(await readFile(join(site(), 'catalog.json'), 'utf8')).toBe('{}')
  })

  it('marks every page so that it offers no reading aloud when reading aloud is off', async () => {
    await writeFile(join(site(), 'cours/poo.html'), '<html lang="fr"><body>cours</body></html>')
    expect(await write('{"readingAloud": false}')).toContain('lecture à voix haute désactivée')
    expect(await readFile(join(site(), 'cours/poo.html'), 'utf8')).toBe(
      '<html lang="fr" data-reading-aloud="off"><body>cours</body></html>',
    )
    expect(await readFile(join(site(), 'catalog.json'), 'utf8')).toBe('{}')
  })

  it('marks a page for both switches when printing and reading aloud are off', async () => {
    await writeFile(join(site(), 'cours/poo.html'), '<html lang="fr"><body>cours</body></html>')
    await write('{"printing": false, "readingAloud": false}')
    expect(await readFile(join(site(), 'cours/poo.html'), 'utf8')).toBe(
      '<html lang="fr" data-printing="off" data-reading-aloud="off"><body>cours</body></html>',
    )
  })

  it('stops the publication on an invalid setting, and says why', async () => {
    await expect(write('{"maintenance": "oui"}')).rejects.toThrow(/doit valoir true ou false/)
    expect(await readFile(join(site(), 'index.html'), 'utf8')).toBe('accueil')
  })
})
