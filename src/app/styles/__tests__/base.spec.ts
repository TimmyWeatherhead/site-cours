// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVariables } from './cssTokens.ts'

/** Accessibility of the base style (2-7): readable colours and a visible focus. */
const baseCss = readFileSync(new URL('../base.css', import.meta.url), 'utf8')
const THEMES = ['dark', 'light'] as const
const FOREGROUNDS = ['--color-text', '--color-muted', '--color-accent'] as const
const BACKGROUNDS = ['--color-background', '--color-surface'] as const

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

  it('shows where the keyboard focus is, in the accent colour', () => {
    expect(baseCss).toMatch(/:focus-visible\s*\{[^}]*outline:\s*[^;]*var\(--color-accent\)/)
  })
})
