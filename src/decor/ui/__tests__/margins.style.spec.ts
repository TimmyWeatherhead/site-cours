import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/App.vue', 'utf8')
const decor = readFileSync('src/decor/ui/MarginDecor.vue', 'utf8')

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
}

describe('wide screens: column and margins', () => {
  it('places the margin decoration in the frame of the site, behind the page', () => {
    expect(app).toMatch(/<MarginDecor \/>/)
    expect(rule(decor, '.margin')).toMatch(/z-index:\s*-1/)
    expect(rule(decor, '.margin')).toMatch(/pointer-events:\s*none/)
  })

  it('fades the name into the background, in the gradient of the author name', () => {
    const tag = rule(decor, '.author-tag')
    expect(tag).toMatch(/font-family:\s*'Rock Salt'/)
    expect(tag).toMatch(/var\(--color-accent\), var\(--color-violet\), var\(--color-pink\)/)
    expect(tag).toMatch(/opacity:\s*0\.06/)
    expect(tag).toMatch(/filter:\s*blur\(1\.5px\)/)
  })

  it('fades the gears as much as the name', () => {
    expect(rule(decor, '.gears')).toMatch(/opacity:\s*0\.22/)
  })
})
