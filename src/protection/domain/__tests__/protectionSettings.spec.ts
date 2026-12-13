import { describe, expect, it } from 'vitest'
import protectionJson from '../../../../config/protection.json'
import { readProtectionSettings } from '../protectionSettings.ts'

const valid = { copyLimit: { maxWords: 24 }, aiCrawlers: ['GPTBot', 'ClaudeBot'] }

describe('readProtectionSettings', () => {
  it('reads the limit of the copies and the AI crawlers', () => {
    expect(readProtectionSettings(valid)).toEqual({
      settings: { maxCopiedWords: 24, aiCrawlers: ['GPTBot', 'ClaudeBot'] },
      problems: [],
    })
  })

  it('accepts the file of the repository', () => {
    expect(readProtectionSettings(protectionJson).problems).toEqual([])
  })

  it('refuses a limit that is not a whole number in its bounds', () => {
    for (const maxWords of [0, 4, 1001, 12.5, '24']) {
      const { problems } = readProtectionSettings({ ...valid, copyLimit: { maxWords } })
      expect(problems).toHaveLength(1)
      expect(problems[0]).toContain('copyLimit.maxWords')
    }
  })

  it('refuses an empty list of crawlers and a name that is not a user agent', () => {
    expect(readProtectionSettings({ ...valid, aiCrawlers: [] }).problems).toHaveLength(1)
    const { problems } = readProtectionSettings({ ...valid, aiCrawlers: ['GPT Bot', 'CCBot'] })
    expect(problems).toEqual([
      '« aiCrawlers » : « GPT Bot » n’est pas un nom de robot (user-agent)',
    ])
  })

  it('refuses a robot of a search engine, which would take the site out of the results', () => {
    const { problems } = readProtectionSettings({ ...valid, aiCrawlers: ['Googlebot'] })
    expect(problems[0]).toContain('Googlebot')
  })

  it('reports an unknown key and keeps the note', () => {
    const { problems } = readProtectionSettings({ ...valid, $comment: 'note', other: 1 })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('other')
  })

  it('refuses what is not an object', () => {
    expect(readProtectionSettings([]).problems).toHaveLength(1)
  })
})
