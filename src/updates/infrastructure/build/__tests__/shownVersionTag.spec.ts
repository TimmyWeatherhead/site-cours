import { describe, expect, it } from 'vitest'
import { readShownVersion } from '../../../application/shownVersion.ts'
import { shownVersionTags } from '../shownVersionTag.ts'

describe('shownVersionTags', () => {
  it('writes in the page the version the application reads back', () => {
    const [tag] = shownVersionTags('{"version":1798403258000,"app":"abc","items":[]}')
    expect(tag?.attrs?.name).toBe('publication')
    expect(readShownVersion(String(tag?.attrs?.content))).toBe(1798403258000)
  })

  it('writes nothing without content, and refuses a broken file', () => {
    expect(shownVersionTags(undefined)).toEqual([])
    expect(() => shownVersionTags('{}')).toThrow('version.json')
  })
})

describe('readShownVersion', () => {
  it('knows a page without a version', () => {
    expect(readShownVersion(undefined)).toBeUndefined()
    expect(readShownVersion('')).toBeUndefined()
    expect(readShownVersion('abc')).toBeUndefined()
  })
})
