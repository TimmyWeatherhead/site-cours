// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from './cssTokens.ts'

/** Accessibility of the base style (2-7): readable colours and a visible focus. */
const baseCss = readFileSync(new URL('../base.css', import.meta.url), 'utf8')
const THEMES = ['dark', 'light'] as const
const FOREGROUNDS = ['--color-text', '--color-muted', '--color-accent'] as const
const BACKGROUNDS = ['--color-background', '--color-surface'] as const
/** Colours added to the palette for the « Aurore × Terminal » look (E-1). */
const PALETTE = [
  '--color-violet',
  '--color-green',
  '--color-orange',
  '--color-yellow',
  '--color-pink',
  '--color-cyan',
] as const

describe('base style', () => {
  it.each(THEMES)(
    'keeps text, muted text and links readable on every background (%s theme)',
    (theme) => {
      const variables = themeVariables(baseCss, theme)
      for (const foreground of FOREGROUNDS) {
        for (const background of BACKGROUNDS) {
          const ratio = contrast(variables.get(foreground) ?? '', variables.get(background) ?? '')
          expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    },
  )

  it.each(THEMES)(
    'keeps the six palette colours readable on every background (%s theme)',
    (theme) => {
      const variables = themeVariables(baseCss, theme)
      for (const colour of PALETTE) {
        expect(variables.get(colour), `${colour} is a colour`).toMatch(/^#[0-9a-f]{6}$/)
        for (const background of BACKGROUNDS) {
          const ratio = contrast(variables.get(colour) ?? '', variables.get(background) ?? '')
          expect(ratio, `${colour} on ${background}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    },
  )

  it.each(THEMES)(
    'keeps the text readable on the glow at the top of the page (%s theme)',
    (theme) => {
      const variables = themeVariables(baseCss, theme)
      for (const glow of ['--color-glow-accent', '--color-glow-violet']) {
        for (const foreground of FOREGROUNDS) {
          const ratio = contrast(variables.get(foreground) ?? '', variables.get(glow) ?? '')
          expect(ratio, `${foreground} on ${glow}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    },
  )

  it('reads the text in Inter and the code in JetBrains Mono, served with the site', () => {
    expect(baseCss).toMatch(/--font-text:\s*'Inter Variable',/)
    expect(baseCss).toMatch(/--font-code:\s*'JetBrains Mono Variable',/)
    expect(baseCss).toMatch(/\nbody\s*\{[^}]*font-family:\s*var\(--font-text\)/)
    expect(baseCss).toMatch(/\npre,\ncode\s*\{[^}]*font-family:\s*var\(--font-code\)/)
    // No font is fetched from another site (privacy of the visitors).
    expect(baseCss).not.toMatch(/fonts\.googleapis|@import\s+url\(\s*['"]?https?:/)
  })

  it('stops a section reached by its anchor below the fixed header', () => {
    expect(baseCss).toMatch(/\[id\]\s*\{[^}]*scroll-margin-top:\s*calc\(var\(--header-height/)
  })

  it('shows where the keyboard focus is, in the accent colour', () => {
    expect(baseCss).toMatch(/:focus-visible\s*\{[^}]*outline:\s*[^;]*var\(--color-accent\)/)
  })

  it('paints the light theme in cream, not pure white, to rest the eyes', () => {
    const variables = themeVariables(baseCss, 'light')
    for (const background of BACKGROUNDS) {
      const colour = variables.get(background) ?? ''
      expect(colour, `${background} is not pure white`).not.toBe('#ffffff')
      const [red, green, blue] = [1, 3, 5].map((start) =>
        parseInt(colour.slice(start, start + 2), 16),
      )
      expect(red, `${background} is warm`).toBeGreaterThan(blue ?? 0)
      expect(green, `${background} is warm`).toBeGreaterThan(blue ?? 0)
    }
  })

  it('lets a wide table scroll sideways in its own frame, not the whole page', () => {
    const frame = /\n\.table-scroll\s*\{([^}]*)\}/.exec(baseCss)?.[1] ?? ''
    expect(frame).toMatch(/overflow-x:\s*auto/)
    expect(frame).toMatch(/max-width:\s*100%/)
  })
})
