import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** jsdom does no layout, so the geometry of the switch is checked from its style rules. */
const source = readFileSync('src/app/display/DisplaySettings.vue', 'utf8')

function rule(selector: string): string {
  const start = source.indexOf(`\n${selector} {`)
  expect(start, `${selector}`).toBeGreaterThan(-1)
  return source.slice(start, source.indexOf('}', start))
}

function rem(block: string, property: string): number {
  const match = new RegExp(`\\n\\s*${property}: ([\\d.]+)rem;`).exec(block)
  expect(match, `${property}`).not.toBeNull()
  return Number(match?.[1]) * 16
}

describe('theme switch geometry', () => {
  it('keeps the knob centred in the oval, as far from each edge it touches', () => {
    const track = rule('.theme-switch')
    const knob = rule('.knob')
    const trackBorder = 1
    expect(knob, `the knob border is inside its size`).toContain('box-sizing: border-box;')
    const inner = rem(track, 'height') - 2 * trackBorder
    const top = rem(knob, 'top')
    const below = inner - top - rem(knob, 'height')
    expect(below, `space under the knob`).toBe(top)
    const innerWidth = rem(track, 'width') - 2 * trackBorder
    const right = rule(".theme-switch[aria-checked='true'] .knob")
    const offset = /left: calc\(100% - ([\d.]+)rem\);/.exec(right)
    expect(offset, `left of the knob on the moon side`).not.toBeNull()
    const rightGap = Number(offset?.[1]) * 16 - rem(knob, 'width')
    expect(rightGap, `space on the moon side`).toBe(rem(knob, 'left'))
    expect(innerWidth - rem(knob, 'width') - rightGap, `the knob stays inside`).toBeGreaterThan(0)
  })
})
