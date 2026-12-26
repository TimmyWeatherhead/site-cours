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

  it('dates a file by its last commit, and gives no date outside a git repository', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cours-git-'))
    try {
      await writeFile(join(root, 'poo.md'), '# POO\n')
      expect(await createFsCourseSource(root).lastModified?.('poo.md')).toBeNull()
      const date = '2026-12-01T08:23:37+01:00'
      const git = (...args: string[]) =>
        execFileSync('git', args, {
          cwd: root,
          env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
        })
      git('init', '-q')
      git('add', '.')
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'cours')
      expect(await createFsCourseSource(root).lastModified?.('poo.md')).toBe(date)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})

// Each test starts Node on the real script: slower than the default 5 s on a
// busy laptop, where the whole suite runs in parallel.
describe('tools/build-content.ts', { timeout: 30_000 }, () => {
  let work: string
  let output: string
  const run = (...options: string[]) =>
    execFileSync(process.execPath, [script, fixture, output, ...options], {
      cwd: work,
      encoding: 'utf8',
      stdio: 'pipe',
    })

  beforeEach(async () => {
    work = await mkdtemp(join(tmpdir(), 'site-cours-'))
    output = join(work, 'public/content')
  })
  afterEach(async () => {
    await rm(work, { recursive: true, force: true })
  })

  it('runs with Node alone and writes the catalog, the courses, the images and the publication', async () => {
    run()

    expect(await listOutput(output)).toEqual([
      'catalog.json',
      'courses/informatique/python/poo-avance.json',
      'courses/informatique/python/poo.json',
      'exercises.json',
      'media/informatique/python/classe.svg',
      'reading.json',
      'search-index.json',
      'version.json',
    ])
    // The publication names the commit of the site, for « Nouveautés ».
    const version = JSON.parse(await readFile(join(output, 'version.json'), 'utf8')) as {
      site: { commit: string }
      courses: unknown[]
    }
    expect(version.site.commit).toMatch(/^[0-9a-f]{40}$/)
    expect(version.courses).toHaveLength(2)
    const course = JSON.parse(
      await readFile(join(output, 'courses/informatique/python/poo.json'), 'utf8'),
    ) as { html: string }
    expect(course.html).toContain('src="media/informatique/python/classe.svg"')
    expect(course.html).toContain('href="/cours/informatique/python/poo-avance#heritage"')
  })

  it('prints the report in French and writes build-report.json in the current directory', async () => {
    const stdout = run()

    expect(stdout).toBe(
      [
        'Contenu construit : 2 cours publiés.',
        '',
        'informatique/python/poo-avance.md',
        '  ligne 8, avertissement : Image sans texte alternatif (img/absente.png)',
        '  ligne 8, avertissement : Image introuvable (img/absente.png)',
        '',
        'Total : 0 erreur, 2 avertissements.',
        '',
      ].join('\n'),
    )
    const report = JSON.parse(await readFile(join(work, 'build-report.json'), 'utf8')) as {
      warningCount: number
    }
    expect(report.warningCount).toBe(2)
  })

  it('exits with 0 despite warnings, and with 1 when --strict is given', () => {
    expect(() => run()).not.toThrow()
    expect(() => run('--strict')).toThrow(expect.objectContaining({ status: 1 }))
  })

  it('empties the output directory first, so a removed course disappears', async () => {
    await mkdir(join(output, 'courses'), { recursive: true })
    await writeFile(join(output, 'courses/supprime.json'), '{}')
    run()
    expect(await listOutput(output)).not.toContain('courses/supprime.json')
  })

  it('refuses an output directory that contains the course directory', () => {
    expect(() =>
      execFileSync(process.execPath, [script, fixture, join(fixture, '..')], { stdio: 'pipe' }),
    ).toThrow(/ne peut pas contenir/)
  })
})
