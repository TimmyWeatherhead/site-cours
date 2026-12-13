/**
 * The folder config/, the global settings of the site, reserved to the admin
 * (.github/CODEOWNERS). Every file has its check here; a file without one is
 * refused, so that no setting escapes the checks. Secrets are refused in
 * every file: they live in the secrets of GitHub.
 */
import { readPythonSandbox } from '../../app/python/domain/pythonSandbox.ts'
import { readDecorConfig } from '../../decor/domain/decorConfig.ts'
import { readSpokenWords } from '../../speech/domain/spokenWords.ts'
import { readVoiceCatalog } from '../../speech/domain/voice.ts'
import {
  findSecrets,
  readSecretRules,
  type SecretFinding,
  type SecretRules,
} from '../domain/secretScan.ts'
import { parseSiteConfig } from '../siteConfig.ts'
import { readProtectionSettings } from '../../protection/domain/protectionSettings.ts'

export interface TextFile {
  /** From the root of the repository, with « / ». */
  readonly path: string
  readonly text: string
}

type Check = (json: unknown) => { readonly problems: readonly string[] }

export const SECRET_RULES_FILE = 'config/secret-patterns.json'
const NO_CHECK: Check = () => ({ problems: [] })

/** Each file of the folder, by name, with its check. */
export const CONFIG_FILES: Readonly<
  Record<string, { readonly json: boolean; readonly check: Check }>
> = {
  'README.md': { json: false, check: NO_CHECK },
  'site.json': { json: true, check: parseSiteConfig },
  'decor.json': { json: true, check: readDecorConfig },
  'voices.json': { json: true, check: readVoiceCatalog },
  'reading-aloud.json': { json: true, check: readSpokenWords },
  'python-sandbox.json': { json: true, check: readPythonSandbox },
  'protection.json': { json: true, check: readProtectionSettings },
  'secret-patterns.json': { json: true, check: readSecretRules },
}

const CONFIG_FOLDER = 'config/'
const SECRETS_ADVICE =
  'Les secrets vont dans les secrets GitHub (Settings → Secrets and variables → Actions), jamais dans un fichier.'

export function checkConfigFolder(files: readonly TextFile[]): string[] {
  const rulesFile = files.find(({ path }) => path === SECRET_RULES_FILE)
  if (!rulesFile) return [`${SECRET_RULES_FILE} : fichier manquant, il faut les règles des secrets`]
  const problems = files.flatMap(checkFile)
  const rules = secretRulesOf(rulesFile)
  if (rules) problems.push(...files.flatMap((file) => secretProblems(rules, file)))
  return problems
}

/** The rules of the secrets, undefined when the file is not valid (its check says why). */
export function secretRulesOf(file: TextFile): SecretRules | undefined {
  const parsed = parseJson(file.text)
  if (!parsed.ok) return undefined
  const { rules, problems } = readSecretRules(parsed.value)
  return problems.length === 0 ? rules : undefined
}

export function secretProblems(rules: SecretRules, file: TextFile): string[] {
  // The rules name the keys of secrets themselves (« secretKeyNames »): only the patterns apply.
  const applied = file.path === SECRET_RULES_FILE ? { ...rules, keyNameFolders: [] } : rules
  return findSecrets(applied, file.path, file.text).map(describeFinding)
}

function describeFinding({ file, line, reason }: SecretFinding): string {
  return `${file}, ligne ${line} : ${reason}. ${SECRETS_ADVICE}`
}

function checkFile({ path, text }: TextFile): string[] {
  const name = path.startsWith(CONFIG_FOLDER) ? path.slice(CONFIG_FOLDER.length) : path
  const entry = CONFIG_FILES[name]
  if (!entry)
    return [
      `${path} : fichier inconnu, chaque réglage doit avoir sa vérification (src/config/application/configFolder.ts)`,
    ]
  if (!entry.json) return []
  const parsed = parseJson(text)
  if (!parsed.ok) return [`${path} : fichier JSON illisible : ${parsed.error}`]
  return entry.check(parsed.value).problems.map((problem) => `${path} : ${problem}`)
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (error) {
    return { ok: false, error: String(error) }
  }
}
