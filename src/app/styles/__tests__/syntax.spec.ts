// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, resolvedThemeColours, themeVariables } from './cssTokens.ts'

/**
 * Code colouring (2-2). The build marks code with highlight.js scope classes
 * (hljs-keyword...); syntax.css gives each scope a colour token, and each
 * theme gives each token a colour readable on the code block background.
 */
const syntaxCss = readFileSync(new URL('../syntax.css', import.meta.url), 'utf8')
const baseCss = readFileSync(new URL('../base.css', import.meta.url), 'utf8')

const THEMES = ['dark', 'light'] as const
const TOKENS = [
  'keyword',
  'string',
  'number',
  'comment',
  'title',
  'type',
  'variable',
  'meta',
] as const

/** Scope classes that highlight.js emits for the languages of the courses. */
const SCOPES = [
  'keyword',
  'built_in',
  'type',
  'literal',
  'number',
  'string',
  'subst',
  'regexp',
  'comment',
  'doctag',
  'meta',
  'title',
  'params',
  'variable',
  'attr',
  'attribute',
  'property',
  'symbol',
  'tag',
  'name',
  'selector-tag',
  'section',
  'bullet',
] as const

describe('code colouring', () => {
  it.each(SCOPES)('gives the scope %s a colour token', (scope) => {
    const rule = new RegExp(`\\.hljs-${scope}[\\s,{][^{]*\\{[^}]*color:\\s*var\\(--code-(\\w+)\\)`)
    const token = rule.exec(syntaxCss)?.[1]
    expect(TOKENS).toContain(token)
  })

  it.each(THEMES)('defines every colour token in the %s theme', (theme) => {
    const variables = resolvedThemeColours([baseCss, syntaxCss], theme)
    for (const token of TOKENS) expect(variables.get(`--code-${token}`)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it.each(THEMES)('colours the code with the palette of the site (%s theme)', (theme) => {
    const variables = themeVariables(syntaxCss, theme)
    expect(variables.get('--code-keyword')).toBe('var(--color-violet)')
    expect(variables.get('--code-string')).toBe('var(--color-green)')
    expect(variables.get('--code-number')).toBe('var(--color-orange)')
    expect(variables.get('--code-type')).toBe('var(--color-yellow)')
    expect(variables.get('--code-variable')).toBe('var(--color-pink)')
    expect(variables.get('--code-meta')).toBe('var(--color-cyan)')
  })

  it.each(THEMES)('keeps every colour readable on the code background (%s theme)', (theme) => {
    const background = themeVariables(baseCss, theme).get('--color-surface') ?? ''
    const variables = resolvedThemeColours([baseCss, syntaxCss], theme)
    for (const token of TOKENS) {
      const colour = variables.get(`--code-${token}`) ?? ''
      expect(contrast(colour, background), `--code-${token}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
