/**
 * The files reserved to the admin, read from .github/CODEOWNERS (the same
 * file GitHub reads): the CI refuses a pull request that changes one of them
 * unless an owner opened it. Only the patterns used by the project are
 * understood: a path from the root, a folder when it ends with « / ».
 */
export interface OwnerRule {
  readonly pattern: string
  /** GitHub accounts, without « @ ». */
  readonly owners: readonly string[]
}

const COMMENT = '#'
const ACCOUNT_SIGN = '@'

export function readCodeOwners(text: string): OwnerRule[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith(COMMENT))
    .map((line) => {
      const [pattern = '', ...owners] = line.split(/\s+/)
      return { pattern, owners: owners.map((owner) => owner.replace(ACCOUNT_SIGN, '')) }
    })
}

export function ownersOf(rules: readonly OwnerRule[], file: string): readonly string[] {
  const matching = rules.filter(({ pattern }) => matches(pattern, file))
  return matching[matching.length - 1]?.owners ?? []
}

/** Messages in French, one for each reserved file changed by someone who does not own it. */
export function ownerProblems(
  rules: readonly OwnerRule[],
  changedFiles: readonly string[],
  author: string,
): string[] {
  return changedFiles.flatMap((file) => {
    const owners = ownersOf(rules, file)
    const allowed = owners.length === 0 || owners.some((owner) => same(owner, author))
    if (allowed) return []
    const names = owners.map((owner) => ACCOUNT_SIGN + owner).join(', ')
    return [
      `${file} est réservé à ${names} : la demande de ${author} doit être relue et fusionnée par l'admin`,
    ]
  })
}

function matches(pattern: string, file: string): boolean {
  const path = pattern.replace(/^\//, '')
  return path.endsWith('/') ? file.startsWith(path) : file === path || file.startsWith(`${path}/`)
}

function same(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase()
}
