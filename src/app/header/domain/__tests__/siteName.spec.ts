import { describe, expect, it } from 'vitest'
import { splitSiteName } from '../siteName.ts'

describe('splitSiteName', () => {
  it('splits the first name, written light, from the rest, written bold', () => {
    expect(splitSiteName('Timmy Weatherhead')).toEqual({ first: 'Timmy', last: 'Weatherhead' })
  })

  it('keeps every word after the first one in the bold part', () => {
    expect(splitSiteName('Ada King Lovelace')).toEqual({ first: 'Ada', last: 'King Lovelace' })
  })

  it('writes a single-word name all bold', () => {
    expect(splitSiteName('Timmy')).toEqual({ first: '', last: 'Timmy' })
  })

  it('ignores the spaces around the name', () => {
    expect(splitSiteName('  Timmy Weatherhead ')).toEqual({ first: 'Timmy', last: 'Weatherhead' })
  })
})
