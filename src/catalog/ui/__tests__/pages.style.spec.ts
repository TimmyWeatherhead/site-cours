import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from '../../../app/styles/__tests__/cssTokens.ts'

const base = readFileSync('src/app/styles/base.css', 'utf8')
const home = readFileSync('src/catalog/ui/HomePage.vue', 'utf8')
const search = readFileSync('src/catalog/ui/SearchPage.vue', 'utf8')
const footer = readFileSync('src/catalog/ui/SiteFooter.vue', 'utf8')
const THEMES = ['dark', 'light'] as const

/** Declarations of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
}

describe('shared touches (Aurore × Terminal)', () => {
  it('paints the page titles with a gradient whose every colour stays readable', () => {
    const title = rule(base, '.aurora-title')
    expect(title).toMatch(
      /linear-gradient\([^;]*var\(--color-text\)[^;]*var\(--color-accent\)[^;]*var\(--color-violet\)/,
    )
    expect(title).toMatch(/background-clip:\s*text/)
    expect(title).toMatch(/color:\s*transparent/)
    for (const theme of THEMES) {
      const colours = themeVariables(base, theme)
      for (const stop of ['--color-text', '--color-accent', '--color-violet']) {
        const ratio = contrast(colours.get(stop) ?? '', colours.get('--color-background') ?? '')
        expect(ratio, `${stop} in the ${theme} theme`).toBeGreaterThanOrEqual(4.5)
      }
    }
    // With forced colours (high contrast), the titles get back a plain colour.
    expect(base).toMatch(
      /@media \(forced-colors: active\)\s*\{\s*\.aurora-title\s*\{[^}]*color:\s*CanvasText/,
    )
  })

  it('marks a section title with a violet « ## », a decoration screen readers skip', () => {
    const mark = rule(base, '.section-mark::before')
    expect(mark).toMatch(/content:\s*'## '\s*\/\s*''/)
    expect(mark).toMatch(/color:\s*var\(--color-violet\)/)
    expect(mark).toMatch(/font-family:\s*var\(--font-code\)/)
  })

  it('floats the cards on frosted glass, with an accent glow under the pointer', () => {
    const card = rule(base, '.card')
    expect(card).toMatch(/border-radius:\s*0\.75rem/)
    expect(card).toMatch(/backdrop-filter:\s*blur\(/)
    expect(rule(base, '.card:hover')).toMatch(/box-shadow:[^;]*var\(--color-accent\)/)
  })
})

describe('home page style', () => {
  it('sets the courses of a chapter out as a grid of cards, chapters in the code font', () => {
    expect(rule(home, '.course-cards')).toMatch(/display:\s*grid/)
    expect(rule(home, 'h3')).toMatch(/font-family:\s*var\(--font-code\)/)
  })
})

describe('search page style', () => {
  it('lights the search field up when it has the focus, and shows each result as a card', () => {
    expect(rule(search, '.search-form input:focus')).toMatch(
      /box-shadow:[^;]*var\(--color-accent\)/,
    )
    expect(rule(search, '.search-form button')).toMatch(/color:\s*var\(--color-accent\)/)
    expect(rule(search, '.result-place')).toMatch(/font-family:\s*var\(--font-code\)/)
  })
})

describe('footer style', () => {
  it('writes the credits as a « // » comment, a decoration screen readers skip', () => {
    expect(rule(footer, '.footer-credits')).toMatch(/font-family:\s*var\(--font-code\)/)
    expect(rule(footer, '.credits::before')).toMatch(/content:\s*'\/\/ '\s*\/\s*''/)
  })

  it('marks the column titles with a « ## » screen readers skip', () => {
    expect(rule(footer, '.footer-title::before')).toMatch(/content:\s*'## '\s*\/\s*''/)
  })
})

describe('course cards of the home page', () => {
  it('open the course by a click anywhere on the card, title and summary', () => {
    expect(rule(home, '.card')).toMatch(/position:\s*relative/)
    const cover = rule(home, '.course-title::after')
    expect(cover).toMatch(/position:\s*absolute/)
    expect(cover).toMatch(/inset:\s*0/)
    expect(cover).toMatch(/content:\s*''/)
  })

  it('separates the chapters of the list with the gradient line of the author name', () => {
    const separator = rule(home, '.chapter + .chapter::before')
    expect(separator).toMatch(
      /linear-gradient\(\s*90deg,\s*transparent,\s*var\(--color-accent\),\s*var\(--color-violet\),\s*transparent\s*\)/,
    )
    expect(separator).toMatch(/height:\s*1px/)
    expect(rule(home, '.chapter + .chapter')).toMatch(/padding-top:\s*2rem/)
    expect(rule(home, 'h3')).toMatch(/color:\s*var\(--color-accent\)/)
  })
})
