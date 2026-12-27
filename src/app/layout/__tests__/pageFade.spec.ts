import { describe, expect, it } from 'vitest'
import { fadeProblems } from '../pageFade.ts'

/** A film of evenly lit frames, from the brightness of each. */
const film = (...brightness: number[]) => brightness.map((light) => [light, light, light])

describe('fadeProblems', () => {
  it('accepts a page that fades into the next one', () => {
    expect(fadeProblems(film(150, 150, 170, 200, 230, 246))).toEqual([])
  })

  it('finds the dark flash between two light pages', () => {
    expect(fadeProblems(film(147, 120, 22, 120, 246))).toContain('flash')
  })

  it('finds the empty light page shown between two darker ones', () => {
    expect(fadeProblems(film(132, 180, 246, 200, 147))).toContain('flash')
  })

  it('finds a page replaced at once', () => {
    expect(fadeProblems(film(147, 147, 199, 199))).toEqual(['abrupt'])
  })

  it('sees the change even when both pages are as bright as each other', () => {
    expect(
      fadeProblems([
        [0, 200],
        [200, 0],
      ]),
    ).toEqual(['abrupt'])
  })

  it('refuses a film where nothing changes: the page was not left', () => {
    expect(() => fadeProblems(film(147, 147))).toThrow('Rien ne change')
    expect(() => fadeProblems([])).toThrow('Rien ne change')
  })
})
