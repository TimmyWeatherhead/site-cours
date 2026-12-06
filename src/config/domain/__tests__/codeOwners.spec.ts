import { describe, expect, it } from 'vitest'
import { ownerProblems, ownersOf, readCodeOwners } from '../codeOwners.ts'

const CODEOWNERS = `# Réservé à l'admin
/config/ @TimmyWeatherhead
/.github/ @TimmyWeatherhead
/README.md @TimmyWeatherhead @Autre
`

describe('readCodeOwners', () => {
  it('reads each rule, without comments and blank lines', () => {
    expect(readCodeOwners(CODEOWNERS)).toEqual([
      { pattern: '/config/', owners: ['TimmyWeatherhead'] },
      { pattern: '/.github/', owners: ['TimmyWeatherhead'] },
      { pattern: '/README.md', owners: ['TimmyWeatherhead', 'Autre'] },
    ])
  })
})

describe('ownersOf', () => {
  const rules = readCodeOwners(CODEOWNERS)

  it('gives the owners of a file inside a reserved folder', () => {
    expect(ownersOf(rules, 'config/site.json')).toEqual(['TimmyWeatherhead'])
    expect(ownersOf(rules, '.github/workflows/ci.yml')).toEqual(['TimmyWeatherhead'])
    expect(ownersOf(rules, 'README.md')).toEqual(['TimmyWeatherhead', 'Autre'])
  })

  it('gives no owner to a free file, nor to a folder of the same start', () => {
    expect(ownersOf(rules, 'src/main.ts')).toEqual([])
    expect(ownersOf(rules, 'configuration/a.json')).toEqual([])
  })

  it('lets the last matching rule win, like GitHub', () => {
    const more = readCodeOwners(`${CODEOWNERS}/config/decor.json @Decorateur\n`)
    expect(ownersOf(more, 'config/decor.json')).toEqual(['Decorateur'])
  })
})

describe('ownerProblems', () => {
  const rules = readCodeOwners(CODEOWNERS)

  it('accepts a pull request of the owner that changes the settings', () => {
    expect(ownerProblems(rules, ['config/site.json', 'src/a.ts'], 'TimmyWeatherhead')).toEqual([])
  })

  it('accepts anybody when no reserved file changes', () => {
    expect(ownerProblems(rules, ['src/a.ts'], 'dependabot[bot]')).toEqual([])
  })

  it('names each reserved file changed by someone else', () => {
    expect(
      ownerProblems(rules, ['config/site.json', '.github/workflows/ci.yml'], 'dependabot[bot]'),
    ).toEqual([
      "config/site.json est réservé à @TimmyWeatherhead : la demande de dependabot[bot] doit être relue et fusionnée par l'admin",
      ".github/workflows/ci.yml est réservé à @TimmyWeatherhead : la demande de dependabot[bot] doit être relue et fusionnée par l'admin",
    ])
  })

  it('compares the accounts without case, like GitHub', () => {
    expect(ownerProblems(rules, ['config/site.json'], 'timmyweatherhead')).toEqual([])
  })
})
