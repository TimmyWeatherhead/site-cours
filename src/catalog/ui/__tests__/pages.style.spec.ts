import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from '../../../app/styles/__tests__/cssTokens.ts'

const base = readFileSync('src/app/styles/base.css', 'utf8')
const search = readFileSync('src/catalog/ui/SearchPage.vue', 'utf8')
const footer = readFileSync('src/catalog/ui/SiteFooter.vue', 'utf8')
const THEMES = ['dark', 'light'] as const

/** Declarations of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
}

const SUBJECTS_WITH_A_COLOUR = [
  'lycee',
  'mathematiques',
  'informatique',
  'conception-industrielle',
  'physique',
  'college',
  'management-de-projet',
]

describe('shared touches', () => {
  it('gives each subject its own colour, on which the background colour reads well', () => {
    const tints = SUBJECTS_WITH_A_COLOUR.map(
      (id) => /--tint:\s*var\((--color-[a-z]+)\)/.exec(rule(base, `[data-subject='${id}']`))?.[1],
    )
    const others = /--tint:\s*var\((--color-[a-z]+)\)/.exec(rule(base, '[data-subject]'))?.[1]
    expect(new Set([...tints, others]).size).toBe(SUBJECTS_WITH_A_COLOUR.length + 1)
    for (const theme of THEMES) {
      const colours = themeVariables(base, theme)
      for (const tint of [...tints, others]) {
        const ratio = contrast(
          colours.get(tint ?? '') ?? '',
          colours.get('--color-background') ?? '',
        )
        expect(ratio, `${tint} in the ${theme} theme`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('keeps the code font for code and for the path of a course, out of the small labels', () => {
    for (const page of [search, footer]) expect(page).not.toContain('--font-code')
  })

  it('leaves room for the entries at the bottom of small screens only', () => {
    expect(base).toMatch(/:root\s*\{\s*--bottom-bar:\s*0px/)
    expect(base).toMatch(
      /@media \(max-width: 63\.99rem\)\s*\{\s*:root\s*\{\s*--bottom-bar:\s*calc\(3\.75rem/,
    )
  })

  it('floats the cards on frosted glass, with an accent glow under the pointer', () => {
    const card = rule(base, '.card')
    expect(card).toMatch(/border-radius:\s*0\.75rem/)
    expect(card).toMatch(/backdrop-filter:\s*blur\(/)
    expect(rule(base, '.card:hover')).toMatch(/box-shadow:[^;]*var\(--color-accent\)/)
  })
})

describe('search page style', () => {
  it('lights the search field up when it has the focus, and shows each result as a card', () => {
    expect(rule(search, '.search-form input:focus')).toMatch(
      /box-shadow:[^;]*var\(--color-accent\)/,
    )
    expect(rule(search, '.search-form button')).toMatch(/color:\s*var\(--color-accent\)/)
  })
})
