import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from '../../../app/styles/__tests__/cssTokens.ts'

// The style of the text itself is shared with the training sessions.
const page =
  readFileSync('src/catalog/ui/CoursePage.vue', 'utf8') +
  readFileSync('src/catalog/ui/courseContent.css', 'utf8')
const tools = readFileSync('src/catalog/ui/CourseTools.vue', 'utf8')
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

  it('marks each section title with a violet « ## », a decoration screen readers skip', () => {
    const mark = rule(page, '.course-content :deep(h2)::before')
    expect(mark).toMatch(/content:\s*'## '\s*\/\s*''/)
    expect(mark).toMatch(/color:\s*var\(--color-violet\)/)
    expect(mark).toMatch(/font-family:\s*var\(--font-code\)/)
  })

  it('takes the 17rem of a hidden side bar for its text', () => {
    expect(page).toMatch(
      /@media \(min-width: 75rem\)\s*\{[^@]*:global\(\.without-sidebar \.course-page\)\s*\{\s*max-width:\s*67rem/,
    )
  })

  it('keeps the back-to-top button in view at the bottom right of the text column', () => {
    const button = rule(page, '.back-to-top')
    expect(button).toMatch(/position:\s*sticky/)
    expect(button).toMatch(/bottom:\s*1rem/)
    expect(button).toMatch(/margin-inline-start:\s*auto/)
  })

  it('breaks a long address or bit of code in the text rather than widen the page', () => {
    expect(rule(page, '.course-content')).toMatch(/overflow-wrap:\s*break-word/)
  })

  it('shows the table of contents without underlined links, on every screen', () => {
    const link = rule(page, '.toc a')
    expect(link).toMatch(/text-decoration:\s*none/)
    expect(link).toMatch(/color:\s*var\(--color-muted\)/)
    expect(rule(page, ".toc a[aria-current='location']")).toMatch(/color:\s*var\(--color-accent\)/)
  })

  it('writes the tags as #tags in the code font, in cyan', () => {
    const tag = rule(tools, '.tags a')
    expect(tag).toMatch(/font-family:\s*var\(--font-code\)/)
    expect(tag).toMatch(/color:\s*var\(--color-cyan\)/)
    expect(rule(tools, '.tags a::before')).toMatch(/content:\s*'#'\s*\/\s*''/)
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

  it('wraps long lines inside the code blocks instead of letting them run out of the frame', () => {
    const block = rule(base, 'pre')
    expect(block).toMatch(/white-space:\s*pre-wrap/)
    expect(block).toMatch(/overflow-wrap:\s*anywhere/)
  })

  it('packs the buttons of a block at the right end of a row of their own, never over the content', () => {
    const row = rule(base, '.block-tools')
    expect(row).toMatch(/display:\s*flex/)
    expect(row).toMatch(/justify-content:\s*flex-end/)
    expect(row).toMatch(/flex-wrap:\s*wrap/)
    for (const button of ['.copy-code', '.run-code', '.diagram-button']) {
      expect(rule(base, button)).not.toMatch(/position:\s*absolute/)
    }
  })
})
