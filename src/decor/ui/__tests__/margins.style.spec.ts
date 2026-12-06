import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const home = readFileSync('src/catalog/ui/HomePage.vue', 'utf8')
const tabs = readFileSync('src/app/home/HomeTabs.vue', 'utf8')
const app = readFileSync('src/App.vue', 'utf8')
const decor = readFileSync('src/decor/ui/MarginDecor.vue', 'utf8')

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
}

describe('wide screens: column and margins', () => {
  it('scrolls the tabs sideways only, without the small vertical bar ▲/▼', () => {
    const bar = rule(tabs, '.home-tabs')
    expect(bar).toMatch(/overflow-x:\s*auto/)
    expect(bar).toMatch(/overflow-y:\s*hidden/)
    // The underline of the current tab stays inside the bar: nothing to scroll down to.
    expect(rule(tabs, '.home-tab.current::after')).toMatch(/bottom:\s*0/)
  })

  it('widens the home column with the screen, from 48 rem, so that a third column of cards fits', () => {
    expect(rule(home, '.home-page')).toMatch(
      /max-width:\s*clamp\(var\(--home-column-min\), var\(--home-column-share\), var\(--home-column-max\)\)/,
    )
    expect(home).toMatch(/--home-column-min:\s*48rem/)
    expect(rule(home, '.course-cards')).toMatch(/minmax\(var\(--card-min-width\), 1fr\)/)
  })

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
