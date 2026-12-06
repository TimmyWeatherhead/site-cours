import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkConfigFolder, CONFIG_FILES, SECRET_RULES_FILE } from '../configFolder.ts'

const fake = (start: string, rest: string) => start + rest
const RULES = JSON.stringify({
  patterns: [{ name: 'jeton GitHub', regex: 'gh[pousr]_[A-Za-z0-9]{36,}' }],
  secretKeyNames: 'token|secret',
  keyNameFolders: ['config/'],
})

describe('checkConfigFolder', () => {
  it('accepts the settings of the repository', () => {
    const files = readdirSync('config').map((name) => ({
      path: `config/${name}`,
      text: readFileSync(`config/${name}`, 'utf8'),
    }))
    expect(checkConfigFolder(files)).toEqual([])
  })

  it('knows every file of the folder: none is left without a check', () => {
    expect([...readdirSync('config')].sort()).toEqual(Object.keys(CONFIG_FILES).sort())
  })

  it('refuses a file of the folder that has no check', () => {
    const files = [
      { path: SECRET_RULES_FILE, text: RULES },
      { path: 'config/autre.json', text: '{}' },
    ]
    expect(checkConfigFolder(files)).toEqual([
      'config/autre.json : fichier inconnu, chaque réglage doit avoir sa vérification (src/config/application/configFolder.ts)',
    ])
  })

  it('names the file of each problem', () => {
    const files = [
      { path: SECRET_RULES_FILE, text: RULES },
      { path: 'config/site.json', text: '{"maintenance": "oui"}' },
    ]
    expect(checkConfigFolder(files)).toEqual([
      'config/site.json : « maintenance » doit valoir true ou false, pas "oui"',
    ])
  })

  it('tells when a JSON file cannot be read', () => {
    const files = [
      { path: SECRET_RULES_FILE, text: RULES },
      { path: 'config/decor.json', text: '{' },
    ]
    expect(checkConfigFolder(files)[0]).toMatch(/^config\/decor\.json : fichier JSON illisible/)
  })

  it('refuses a secret written in a settings file', () => {
    const token = fake('ghp_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8')
    const files = [
      { path: SECRET_RULES_FILE, text: RULES },
      { path: 'config/site.json', text: `{\n"$comment": "${token}"\n}` },
    ]
    expect(checkConfigFolder(files)).toEqual([
      'config/site.json, ligne 2 : jeton GitHub. Les secrets vont dans les secrets GitHub (Settings → Secrets and variables → Actions), jamais dans un fichier.',
    ])
  })

  it('cannot work without the rules of the secrets', () => {
    expect(checkConfigFolder([{ path: 'config/site.json', text: '{}' }])).toEqual([
      `${SECRET_RULES_FILE} : fichier manquant, il faut les règles des secrets`,
    ])
  })
})
