import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { addEasyReadButtons } from '../easyReadButtons.ts'

/**
 * The triangle of the play button of a box « Facile à lire » sits in the
 * middle of its circle (seen off centre by Timmy on 13 December 2026: a
 * text glyph ▶ follows the font, not the circle). It is drawn by the style,
 * and its centre of gravity, one third of its width from its flat side, is
 * put on the centre of the circle. jsdom does no layout, so the rules are read.
 */
const css = readFileSync('src/speech/ui/speech.css', 'utf8')

function rule(selector: string): string {
  const start = css.indexOf(`\n${selector} {`)
  expect(start).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

function value(block: string, property: string): string {
  const match = new RegExp(`\\n\\s*${property}: ([^;]+);`).exec(block)
  expect(match).not.toBeNull()
  return match?.[1] ?? ''
}

describe('easy-to-read play button geometry', () => {
  it('draws no text glyph, so the font cannot move the triangle', () => {
    document.body.innerHTML =
      '<details class="easy-read"><summary>Facile à lire</summary></details>'
    addEasyReadButtons(document.body, () => undefined)
    const button = document.querySelector('.easy-read-play')
    expect(button?.textContent).toBe('')
    expect(button?.getAttribute('aria-label')).toBe('Écouter ce texte facile à lire')
  })

  it('centres the box of the triangle in the circle', () => {
    const button = rule('.course-content .easy-read-play')
    expect(value(button, 'box-sizing')).toBe('border-box')
    expect(value(button, 'width')).toBe(value(button, 'height'))
    expect(value(button, 'border-radius')).toBe('50%')
    expect(value(button, 'place-items')).toBe('center')
    expect(value(button, 'padding')).toBe('0')
  })

  it('puts the centre of gravity of the triangle on the centre of the circle', () => {
    const triangle = rule('.course-content .easy-read-play::before')
    expect(value(triangle, 'content')).toBe("''")
    expect(value(triangle, 'width')).toBe('var(--play-triangle-width)')
    expect(value(triangle, 'clip-path')).toBe('polygon(0 0, 100% 50%, 0 100%)')
    // Centred box shifted by width/2 − width/3: a margin of width/3 on one side only.
    expect(value(triangle, 'margin-inline-start')).toBe('calc(var(--play-triangle-width) / 3)')
  })
})
