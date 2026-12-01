// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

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

/** Custom properties declared in the block `:root[data-theme='<theme>'] {...}`. */
function themeVariables(css: string, theme: string): Map<string, string> {
  const block = new RegExp(`:root\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`).exec(css)
  const variables = new Map<string, string>()
  for (const [, name = '', value = ''] of (block?.[1] ?? '').matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    variables.set(name, value.trim())
  }
  return variables
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

describe('code colouring', () => {
  it.each(SCOPES)('gives the scope %s a colour token', (scope) => {
    const rule = new RegExp(`\\.hljs-${scope}[\\s,{][^{]*\\{[^}]*color:\\s*var\\(--code-(\\w+)\\)`)
    const token = rule.exec(syntaxCss)?.[1]
    expect(TOKENS).toContain(token)
  })

  it.each(THEMES)('defines every colour token in the %s theme', (theme) => {
    const variables = themeVariables(syntaxCss, theme)
    for (const token of TOKENS) expect(variables.get(`--code-${token}`)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it.each(THEMES)('keeps every colour readable on the code background (%s theme)', (theme) => {
    const background = themeVariables(baseCss, theme).get('--color-surface') ?? ''
    const variables = themeVariables(syntaxCss, theme)
    for (const token of TOKENS) {
      const colour = variables.get(`--code-${token}`) ?? ''
      expect(contrast(colour, background), `--code-${token}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
