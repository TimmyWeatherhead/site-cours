import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const FOLDER = '.github/workflows'
const workflows = readdirSync(FOLDER)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ name, text: readFileSync(`${FOLDER}/${name}`, 'utf8') }))

describe('GitHub workflows (ANSSI recommendations)', () => {
  it('pins every action to the exact commit of a release, named in a comment', () => {
    for (const { name, text } of workflows) {
      // A workflow of this repository, called at the same commit, needs no pin.
      const uses = [...text.matchAll(/uses:(?!\s*\.\/)\s*(.+)$/gm)].map((match) => match[1]?.trim())
      expect(uses.length, `${name}`).toBeGreaterThan(0)
      for (const action of uses)
        expect(action, `${name}: ${action}`).toMatch(
          /^[\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/,
        )
    }
  })

  it('keeps the GitHub token out of every checked-out folder', () => {
    for (const { name, text } of workflows) {
      const checkouts = text.match(/uses:\s*actions\/checkout@/g)?.length ?? 0
      const withoutToken = text.match(/persist-credentials:\s*false/g)?.length ?? 0
      expect(withoutToken, `${name}`).toBe(checkouts)
    }
  })
})

describe('GitHub workflows (project rules)', () => {
  it('lets only the admin change the reserved files in a pull request', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    expect(ci).toMatch(/node tools\/check-owners\.ts "origin\/\$BASE" "\$AUTHOR"/)
    expect(ci).toMatch(/AUTHOR: \$\{\{ github\.event\.pull_request\.user\.login \}\}/)
  })

  it('checks that the structure guide of the courses cites what the rendering reads', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    expect(ci).toMatch(/node tools\/check-structure-guide\.ts cours-content/)
  })

  it('reads the course repository in config/site.json, never by hand', () => {
    for (const { text } of workflows.filter((workflow) =>
      workflow.text.includes('cours-content'),
    )) {
      expect(text).toMatch(/\.identity\.githubOwner \+ "\/" \+ \.identity\.coursesRepository/)
      expect(text).not.toMatch(/repository: .*\/Cours\b/)
    }
  })

  it('reads a private course repository with its own key, handed to the checks', () => {
    const fetching = workflows.filter(({ text }) => text.includes('path: cours-content'))
    expect(fetching.map(({ name }) => name).toSorted()).toEqual(['ci.yml', 'deploy.yml'])
    for (const { name, text } of fetching)
      expect(text, `${name}`).toContain('token: ${{ secrets.COURSES_READ_TOKEN || github.token }}')
    const deploy = workflows.find(({ name }) => name === 'deploy.yml')?.text ?? ''
    expect(deploy).toContain('      COURSES_READ_TOKEN: ${{ secrets.COURSES_READ_TOKEN }}\n')
    // Handed one by one: the checks never receive the other secrets.
    expect(deploy).not.toContain('secrets: inherit')
  })

  it('checks the message of every commit of a pull request', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    expect(ci).toMatch(/fetch-depth:\s*0/)
    expect(ci).toMatch(/node tools\/check-commits\.mjs/)
  })

  it('publishes nothing unless every check is green', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    const deploy = workflows.find(({ name }) => name === 'deploy.yml')?.text ?? ''
    expect(ci).toMatch(/^ {2}workflow_call:$/m)
    expect(deploy).toMatch(
      /^ {2}checks:\n {4}name: Checks\n {4}uses: \.\/\.github\/workflows\/ci\.yml$/m,
    )
    expect(deploy).toMatch(/^ {4}needs: \[checks, build\]$/m)
    // A check that may fail without a word, or a publication in spite of it.
    for (const text of [ci, deploy]) expect(text).not.toContain('continue-on-error')
    expect(deploy.slice(deploy.indexOf('\n  deploy:'))).not.toMatch(/^ {4}if:/m)
  })

  it('films the pages while they change', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    expect(ci).toContain('npm run fades -- http://localhost:4173/')
  })

  it('applies the site settings (maintenance) to the site it publishes', () => {
    const deploy = workflows.find(({ name }) => name === 'deploy.yml')?.text ?? ''
    const apply = deploy.indexOf('node tools/apply-site-config.ts dist')
    expect(apply).toBeGreaterThan(deploy.indexOf('npm run share-image'))
    expect(apply).toBeLessThan(deploy.indexOf('upload-pages-artifact'))
  })

  it('publishes only voices whose licences were read again, with their digests checked', () => {
    const deploy = workflows.find(({ name }) => name === 'deploy.yml')?.text ?? ''
    const check = deploy.indexOf('npm run voices -- check')
    const fetch = deploy.indexOf('npm run voices -- fetch dist/voix')
    expect(check).toBeGreaterThan(deploy.indexOf('npm run build-only'))
    expect(fetch).toBeGreaterThan(check)
    expect(fetch).toBeLessThan(deploy.indexOf('upload-pages-artifact'))
  })

  it('checks the voices on each pull request, genders measured', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    expect(ci).toContain('npm run voices -- check')
    expect(ci).toContain('npm run voices -- pitch voix-local --survey')
  })

  it('reserves the site settings to the admin', () => {
    expect(readFileSync('.github/CODEOWNERS', 'utf8')).toMatch(/^\/config\/\s+@TimmyWeatherhead$/m)
  })

  it('formats the whole repository, pages and documents as well as the code', () => {
    const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts
    expect(scripts['check:format']).toMatch(/ \.$/)
    expect(scripts.format).toMatch(/ \.$/)
  })

  it('leaves the Google Search Console file exactly as Google gave it', () => {
    expect(readFileSync('.prettierignore', 'utf8')).toMatch(/^public\/google[0-9a-f]+\.html$/m)
  })

  it('checks every page on every screen in the shards of tools/screens.json, side by side', () => {
    const ci = workflows.find(({ name }) => name === 'ci.yml')?.text ?? ''
    const screens = JSON.parse(readFileSync('tools/screens.json', 'utf8'))
    expect(Number.isInteger(screens.shards) && screens.shards > 0).toBe(true)
    // The matrix is read in tools/screens.json, never written by hand.
    expect(ci).toMatch(/jq -c '\[range\(1; \.shards \+ 1\)\]' tools\/screens\.json/)
    expect(ci).toMatch(/shard: \$\{\{ fromJSON\(needs\.build\.outputs\.shards\) \}\}/)
    expect(ci).toMatch(/fail-fast: false/)
    // The site is built once and shared with every shard.
    expect(ci).toContain('npm run screens -- http://localhost:4173/ "$SHARD/$SHARDS"')
    expect(ci).toMatch(/uses: actions\/download-artifact@/)
  })
})
