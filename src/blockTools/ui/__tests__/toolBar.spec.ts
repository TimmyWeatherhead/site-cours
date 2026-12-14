import { describe, expect, it } from 'vitest'
import { TOOL_BAR_CLASS, edgeOf, toolBar } from '../toolBar.ts'

function block(html: string): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = html
  return root.querySelector<HTMLElement>('.block')!
}

describe('toolBar', () => {
  it('puts the row first in a block whose top right corner is free', () => {
    const formula = block('<div class="block"><span>x</span></div>')
    const bar = toolBar(formula)
    expect(formula.firstElementChild).toBe(bar)
    expect(bar.classList.contains(TOOL_BAR_CLASS)).toBe(true)
  })

  it('puts it last in a block inside a calculation, whose top right holds « − détail » / « + détail »', () => {
    const formula = block(
      '<div class="calculation"><ul><li><div class="block"><span>x</span></div></li></ul></div>',
    )
    expect(edgeOf(formula)).toBe('bottom')
    const bar = toolBar(formula)
    expect(formula.lastElementChild).toBe(bar)
  })

  it('gives the same row again, so every button of a block stands on one line', () => {
    const code = block('<div class="block"><pre>x</pre></div>')
    expect(toolBar(code, 'top')).toBe(toolBar(code, 'top'))
    expect(code.querySelectorAll(`.${TOOL_BAR_CLASS}`)).toHaveLength(1)
  })
})
