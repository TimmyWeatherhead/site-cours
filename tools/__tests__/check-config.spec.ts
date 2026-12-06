// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const script = fileURLToPath(new URL('../check-config.ts', import.meta.url))
const owners = fileURLToPath(new URL('../check-owners.ts', import.meta.url))
const fake = (start: string, rest: string) => start + rest
const TOKEN = fake('ghp_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8')

describe('tools/check-config.ts and tools/check-owners.ts', () => {
  let work: string
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=Marklhor', '-c', 'user.email=m@example.org', ...args], {
      cwd: work,
      encoding: 'utf8',
    })
  const run = (tool: string, ...args: string[]) =>
    execFileSync(process.execPath, [tool, ...args], { cwd: work, encoding: 'utf8', stdio: 'pipe' })

  beforeEach(async () => {
    work = await mkdtemp(join(tmpdir(), 'check-config-'))
    await cp('config', join(work, 'config'), { recursive: true })
    await cp('.github/CODEOWNERS', join(work, '.github/CODEOWNERS'))
    await writeFile(join(work, 'notes.md'), 'rien de secret\n')
    git('init', '-q', '-b', 'main')
    git('add', '.')
    git('commit', '-q', '-m', 'chore: start')
  })
  afterEach(async () => {
    await rm(work, { recursive: true, force: true })
  })

  it('accepts valid settings and a repository without secret', () => {
    expect(run(script)).toContain('Réglages valides, aucun secret')
  })

  it('refuses a token in any file of the repository, and says where', async () => {
    await writeFile(join(work, 'notes.md'), `ligne\njeton ${TOKEN}\n`)
    expect(() => run(script)).toThrow(/notes\.md, ligne 2 : jeton GitHub/)
  })

  it('refuses an invalid setting', async () => {
    await writeFile(join(work, 'config/site.json'), '{"maintenance": "oui"}')
    expect(() => run(script)).toThrow(
      /config\/site\.json : « maintenance » doit valoir true ou false/,
    )
  })

  it('refuses a change of the settings by another account than the owner', async () => {
    git('checkout', '-q', '-b', 'change')
    await writeFile(join(work, 'config/site.json'), '{"maintenance": true}')
    git('commit', '-q', '-am', 'chore: maintenance')
    expect(() => run(owners, 'main', 'dependabot[bot]')).toThrow(
      /config\/site\.json est réservé à @TimmyWeatherhead/,
    )
    expect(run(owners, 'main', 'TimmyWeatherhead')).toContain('Fichiers réservés : rien à signaler')
  })

  it('reads the owners on the base branch, so that a pull request cannot change them', async () => {
    git('checkout', '-q', '-b', 'take-over')
    await writeFile(join(work, '.github/CODEOWNERS'), '/config/ @Intrus\n')
    await writeFile(join(work, 'config/site.json'), '{"maintenance": true}')
    git('commit', '-q', '-am', 'chore: take over')
    expect(() => run(owners, 'main', 'Intrus')).toThrow(/réservé à @TimmyWeatherhead/)
  })
})
