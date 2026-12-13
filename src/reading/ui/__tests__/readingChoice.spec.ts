import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * The two lists at the top of a course (« Lire au niveau », « Détail des
 * calculs ») share one small pill, shaped like the facts written just under
 * them (≈ min de lecture). jsdom does no layout, so the rules are read.
 */
const PIXELS_PER_REM = 16
/** WCAG 2.2, 2.5.8: a target at least 24 × 24 CSS pixels. */
const MINIMUM_TARGET_PIXELS = 24
/** The former boxes were 2.75rem high, twice a line of the facts. */
const FORMER_HEIGHT_REM = 2.75
const FACTS_FONT_SIZE_REM = 0.78
/** Space kept between the lists and « Réalisé par … » under them (seen touching by Timmy). */
const MINIMUM_GAP_UNDER_REM = 0.5

const stylesheet = readFileSync('src/reading/ui/readingChoice.css', 'utf8')
const components = ['src/reading/ui/ReadingLevel.vue', 'src/reading/ui/CalculationDetail.vue']

function rule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`)
  expect(start).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

function rem(block: string, property: string): number {
  const match = new RegExp(`\\n\\s*${property}: ([\\d.]+)rem;`).exec(block)
  expect(match).not.toBeNull()
  return Number(match?.[1])
}

describe('reading choice pill', () => {
  it('is loaded for the whole site', () => {
    expect(readFileSync('src/main.ts', 'utf8')).toContain("import './reading/ui/readingChoice.css'")
  })

  it.each(components)('is the only style of the list of %s', (path) => {
    const source = readFileSync(path, 'utf8')
    expect(source).toContain('<select class="reading-choice"')
    expect(source).not.toMatch(/\nselect \{/)
  })

  it('is a pill as small as a line of the facts, still easy to touch', () => {
    const pill = rule(stylesheet, '.reading-choice')
    const height = rem(pill, 'height')
    expect(pill).toContain('border-radius: 999px;')
    expect(height).toBeLessThan(FORMER_HEIGHT_REM)
    expect(height * PIXELS_PER_REM).toBeGreaterThanOrEqual(MINIMUM_TARGET_PIXELS)
    expect(pill).toContain('box-sizing: border-box;')
    expect(rem(pill, 'font-size')).toBeGreaterThanOrEqual(FACTS_FONT_SIZE_REM)
  })

  it('keeps each label on one line with its list', () => {
    expect(rule(stylesheet, '.reading-choice-label')).toContain('white-space: nowrap;')
    for (const path of components) {
      const source = readFileSync(path, 'utf8')
      expect(source).toMatch(/class="[^"]*\breading-choice-label\b[^"]*"/)
    }
    const detail = readFileSync('src/reading/ui/CalculationDetail.vue', 'utf8')
    expect(rule(detail, '.calculation-detail')).toContain('flex-wrap: nowrap;')
  })

  it('shrinks the list rather than pushing the page sideways on a narrow screen', () => {
    expect(rule(stylesheet, '.reading-choice')).toContain('min-width: 0;')
    const detail = readFileSync('src/reading/ui/CalculationDetail.vue', 'utf8')
    expect(rule(detail, '.calculation-detail')).toContain('max-width: 100%;')
    const level = readFileSync('src/reading/ui/ReadingLevel.vue', 'utf8')
    expect(rule(level, '.reading-level-choice')).toContain('max-width: 100%;')
  })

  it('leaves room before the credit written under the lists', () => {
    const page = readFileSync('src/catalog/ui/CoursePage.vue', 'utf8')
    const credit = rule(page, '\n.course-maker')
    const margin = /\n\s*margin: ([\d.]+)rem /.exec(credit)
    expect(margin).not.toBeNull()
    expect(Number(margin?.[1])).toBeGreaterThanOrEqual(MINIMUM_GAP_UNDER_REM)
  })
})
