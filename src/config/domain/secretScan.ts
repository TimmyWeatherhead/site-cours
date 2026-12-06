/**
 * No secret in the repository (asked by Timmy on 2026-12-06): tokens and
 * keys live in the secrets of GitHub, never in a file. The rules, in
 * config/secret-patterns.json, are reserved to the admin like every setting,
 * so that nobody else can weaken the check.
 */
import { isObject, unknownKeys } from './settingsFields.ts'

export interface SecretPattern {
  /** What the pattern finds, in French, shown in the report. */
  readonly name: string
  readonly regex: string
}

export interface SecretRules {
  /** Shapes of known tokens and keys, refused in every file. */
  readonly patterns: readonly SecretPattern[]
  /** Names of keys that hold a secret (alternatives of a regular expression, any case). */
  readonly secretKeyNames: string
  /** Folders where such a key may not have a value: the settings. */
  readonly keyNameFolders: readonly string[]
}

export interface SecretFinding {
  readonly file: string
  /** From 1. */
  readonly line: number
  readonly reason: string
}

export function findSecrets(rules: SecretRules, file: string, text: string): SecretFinding[] {
  const findings: SecretFinding[] = []
  const patterns = rules.patterns.map(({ name, regex }) => ({ name, regex: new RegExp(regex) }))
  const judgeKeys = rules.keyNameFolders.some((folder) => file.startsWith(folder))
  const secretKey = new RegExp(`"([^"]*(?:${rules.secretKeyNames})[^"]*)"\\s*:\\s*"([^"]+)"`, 'i')
  text.split('\n').forEach((content, index) => {
    const line = index + 1
    for (const { name, regex } of patterns)
      if (regex.test(content)) findings.push({ file, line, reason: name })
    const key = judgeKeys ? secretKey.exec(content) : null
    if (key)
      findings.push({ file, line, reason: `réglage « ${key[1]} » qui ressemble à un secret` })
  })
  return findings
}

export interface SecretRulesReading {
  readonly rules: SecretRules
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

const KNOWN_KEYS = ['patterns', 'secretKeyNames', 'keyNameFolders']

export function readSecretRules(raw: unknown): SecretRulesReading {
  const problems: string[] = []
  if (!isObject(raw)) {
    problems.push('le fichier doit contenir un objet { … }')
    return { rules: { patterns: [], secretKeyNames: '', keyNameFolders: [] }, problems }
  }
  unknownKeys(raw, KNOWN_KEYS, '', problems)
  const patterns = readPatterns(raw.patterns, problems)
  const secretKeyNames = typeof raw.secretKeyNames === 'string' ? raw.secretKeyNames : ''
  if (secretKeyNames === '' || !isRegex(secretKeyNames))
    problems.push('« secretKeyNames » doit être une expression régulière non vide')
  const folders = raw.keyNameFolders
  const keyNameFolders = Array.isArray(folders)
    ? folders.filter((folder): folder is string => typeof folder === 'string')
    : []
  if (!Array.isArray(folders) || keyNameFolders.length !== folders.length)
    problems.push('« keyNameFolders » doit être une liste de dossiers ["config/"]')
  return { rules: { patterns, secretKeyNames, keyNameFolders }, problems }
}

function readPatterns(raw: unknown, problems: string[]): SecretPattern[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    problems.push('« patterns » doit contenir au moins un motif { "name", "regex" }')
    return []
  }
  const patterns: SecretPattern[] = []
  raw.forEach((entry: unknown, index) => {
    const where = `patterns[${index}]`
    if (!isObject(entry) || typeof entry.name !== 'string' || typeof entry.regex !== 'string') {
      problems.push(`« ${where} » doit être un motif { "name": "…", "regex": "…" }`)
      return
    }
    unknownKeys(entry, ['name', 'regex'], `${where}.`, problems)
    if (!isRegex(entry.regex))
      problems.push(`« ${where}.regex » n'est pas une expression régulière valide : ${entry.regex}`)
    else patterns.push({ name: entry.name, regex: entry.regex })
  })
  return patterns
}

function isRegex(source: string): boolean {
  try {
    new RegExp(source)
    return true
  } catch {
    return false
  }
}
