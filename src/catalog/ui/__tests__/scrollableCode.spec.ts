import { describe, expect, it } from 'vitest'
import { letKeyboardScrollCode, letKeyboardScrollTables } from '../scrollableCode.ts'

/** A code block as wide as `content` in a box `box` pixels wide. */
function codeBlock(content: number, box: number): HTMLPreElement {
  const block = document.createElement('pre')
  Object.defineProperty(block, 'scrollWidth', { value: content, configurable: true })
  Object.defineProperty(block, 'clientWidth', { value: box, configurable: true })
  return block
}

describe('letKeyboardScrollCode', () => {
  it('lets the keyboard reach a code block wider than its box, so its arrows scroll it', () => {
    const root = document.createElement('article')
    const wide = codeBlock(900, 600)
    root.append(codeBlock(600, 600), wide)
    letKeyboardScrollCode(root)
    expect(wide.getAttribute('tabindex')).toBe('0')
    expect(wide.getAttribute('role')).toBe('region')
    // Named by its place among the code blocks, so each region has its own name.
    expect(wide.getAttribute('aria-label')).toBe('Bloc de code 2')
  })

  it('leaves out of the tab order a code block that fits, even one that used to overflow', () => {
    const root = document.createElement('article')
    const narrow = codeBlock(600, 600)
    narrow.setAttribute('tabindex', '0')
    narrow.setAttribute('role', 'region')
    narrow.setAttribute('aria-label', 'Bloc de code 1')
    root.append(narrow)
    letKeyboardScrollCode(root)
    expect(narrow.hasAttribute('tabindex')).toBe(false)
    expect(narrow.hasAttribute('role')).toBe(false)
    expect(narrow.hasAttribute('aria-label')).toBe(false)
  })
})

describe('letKeyboardScrollTables', () => {
  /** The frame of a table, as the Markdown renderer writes it, as wide as `content` in a box `box` wide. */
  function tableFrame(content: number, box: number): HTMLDivElement {
    const frame = document.createElement('div')
    frame.className = 'table-scroll'
    frame.append(document.createElement('table'))
    Object.defineProperty(frame, 'scrollWidth', { value: content, configurable: true })
    Object.defineProperty(frame, 'clientWidth', { value: box, configurable: true })
    return frame
  }

  it('lets the keyboard reach a table wider than the screen, and only that one', () => {
    const root = document.createElement('article')
    const narrow = tableFrame(300, 360)
    const wide = tableFrame(700, 360)
    root.append(narrow, wide)
    letKeyboardScrollTables(root)
    expect(wide.getAttribute('tabindex')).toBe('0')
    expect(wide.getAttribute('role')).toBe('region')
    expect(wide.getAttribute('aria-label')).toBe('Tableau 2')
    expect(narrow.hasAttribute('tabindex')).toBe(false)
  })
})
