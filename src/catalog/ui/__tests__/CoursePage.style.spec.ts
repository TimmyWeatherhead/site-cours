import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from '../../../app/styles/__tests__/cssTokens.ts'

const page = readFileSync('src/catalog/ui/CoursePage.vue', 'utf8')
const base = readFileSync('src/app/styles/base.css', 'utf8')
const THEMES = ['dark', 'light'] as const

/** Declarations of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
}

describe('course page style (Aurore × Terminal)', () => {
  it('writes the path as a « $ cd » command, a decoration screen readers skip', () => {
    expect(rule(page, '.breadcrumb')).toMatch(/font-family:\s*var\(--font-code\)/)
    const prompt = rule(page, '.breadcrumb::before')
    expect(prompt).toMatch(/content:\s*'\$ cd '\s*\/\s*''/)
    expect(prompt).toMatch(/color:\s*var\(--color-green\)/)
  })

  it('paints the title with a gradient whose every colour stays readable', () => {
    const title = rule(page, '.course-head h1')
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
    // With forced colours (high contrast), the title gets back a plain colour.
    expect(page).toMatch(
      /@media \(forced-colors: active\)\s*\{\s*\.course-head h1\s*\{[^}]*color:\s*CanvasText/,
    )
  })

  it('marks each section title with a violet « ## », a decoration screen readers skip', () => {
    const mark = rule(page, '.course-content :deep(h2)::before')
    expect(mark).toMatch(/content:\s*'## '\s*\/\s*''/)
    expect(mark).toMatch(/color:\s*var\(--color-violet\)/)
    expect(mark).toMatch(/font-family:\s*var\(--font-code\)/)
  })

  it('writes the tags as #tags in the code font, in cyan', () => {
    const tag = rule(page, '.tags a')
    expect(tag).toMatch(/font-family:\s*var\(--font-code\)/)
    expect(tag).toMatch(/color:\s*var\(--color-cyan\)/)
    expect(rule(page, '.tags a::before')).toMatch(/content:\s*'#'\s*\/\s*''/)
    for (const theme of THEMES) {
      const colours = themeVariables(base, theme)
      for (const background of ['--color-background', '--color-surface']) {
        const ratio = contrast(colours.get('--color-cyan') ?? '', colours.get(background) ?? '')
        expect(ratio, `cyan on ${background} in the ${theme} theme`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('lifts the code blocks off the page with rounded corners and a glow', () => {
    const block = rule(base, 'pre')
    expect(block).toMatch(/border-radius:\s*0\.75rem/)
    expect(block).toMatch(/box-shadow:[^;]*var\(--color-accent\)/)
  })
})
