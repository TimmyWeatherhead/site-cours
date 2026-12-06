import { describe, expect, it } from 'vitest'
import { findSecrets, readSecretRules, type SecretRules } from '../secretScan.ts'

/** Fake secrets, cut in two so that this file itself holds none. */
const fake = (start: string, rest: string) => start + rest
const GITHUB_TOKEN = fake('ghp_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8')
const ANTHROPIC_KEY = fake('sk-ant-', 'api03-abcdefghijklmnopqrstuvwxyz012345')

const RULES: SecretRules = {
  patterns: [
    { name: 'jeton GitHub', regex: 'gh[pousr]_[A-Za-z0-9]{36,}' },
    { name: 'clé Anthropic', regex: 'sk-ant-[A-Za-z0-9_-]{20,}' },
  ],
  secretKeyNames: 'token|secret|password|api[_-]?key',
  keyNameFolders: ['config/'],
}

describe('findSecrets', () => {
  it('finds a known token anywhere in a file, with its line', () => {
    const text = `# notes\nconst token = '${GITHUB_TOKEN}'\n`
    expect(findSecrets(RULES, 'src/notes.ts', text)).toEqual([
      { file: 'src/notes.ts', line: 2, reason: 'jeton GitHub' },
    ])
  })

  it('finds every kind of token of the rules', () => {
    const text = `${GITHUB_TOKEN}\n${ANTHROPIC_KEY}`
    expect(findSecrets(RULES, 'a.md', text).map(({ reason }) => reason)).toEqual([
      'jeton GitHub',
      'clé Anthropic',
    ])
  })

  it('lets a workflow name a secret of GitHub, which holds no value', () => {
    expect(findSecrets(RULES, '.github/workflows/a.yml', 'token: ${{ secrets.TOKEN }}')).toEqual([])
  })

  it('refuses, in a settings file, a key named like a secret that has a value', () => {
    const text = '{\n  "maintenance": false,\n  "apiKey": "abc"\n}'
    expect(findSecrets(RULES, 'config/site.json', text)).toEqual([
      { file: 'config/site.json', line: 3, reason: 'réglage « apiKey » qui ressemble à un secret' },
    ])
  })

  it('does not judge key names outside the settings folder', () => {
    expect(findSecrets(RULES, 'src/a.json', '{ "token": "x" }')).toEqual([])
  })

  it('accepts an empty value: there is nothing secret in it', () => {
    expect(findSecrets(RULES, 'config/site.json', '{ "token": "" }')).toEqual([])
  })

  it('keeps hashes and commit numbers, which are not secrets', () => {
    const text = '{ "revision": "5ec43b186ef915a195d3ddbcfd9916e76c503c3f" }'
    expect(findSecrets(RULES, 'config/voices.json', text)).toEqual([])
  })
})

describe('readSecretRules', () => {
  it('reads the rules of the file', () => {
    expect(readSecretRules({ $comment: 'x', ...RULES })).toEqual({ rules: RULES, problems: [] })
  })

  it('refuses a rule whose pattern is not a valid regular expression', () => {
    const { problems } = readSecretRules({ ...RULES, patterns: [{ name: 'x', regex: '(' }] })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(
      /^« patterns\[0\]\.regex » n'est pas une expression régulière valide/,
    )
  })

  it('refuses a file without any pattern: the check would find nothing', () => {
    expect(readSecretRules({ ...RULES, patterns: [] }).problems).toEqual([
      '« patterns » doit contenir au moins un motif { "name", "regex" }',
    ])
  })

  it('names an unknown setting', () => {
    expect(readSecretRules({ ...RULES, extra: 1 }).problems).toEqual([
      'réglage inconnu « extra » (réglages connus : patterns, secretKeyNames, keyNameFolders)',
    ])
  })
})
