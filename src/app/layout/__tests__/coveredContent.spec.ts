import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { findCoveredContent } from '../coveredContent.ts'

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** Where each piece of text of the test page is drawn. */
const textBoxes = new WeakMap<Node, Box[]>()

function rect({ left, top, right, bottom }: Box): DOMRect {
  return { left, top, right, bottom, width: right - left, height: bottom - top } as DOMRect
}

/** An element of the page drawn in `box`. */
function element(tag: string, box: Box, parent: Element, className = ''): HTMLElement {
  const created = document.createElement(tag)
  created.className = className
  created.getBoundingClientRect = () => rect(box)
  parent.append(created)
  return created
}

/** A piece of text drawn in `boxes` (one per line). */
function text(content: string, parent: Element, ...boxes: Box[]): Text {
  const node = document.createTextNode(content)
  textBoxes.set(node, boxes)
  parent.append(node)
  return node
}

/** A button drawn in `box`, labelled `label`, standing apart in a row of buttons (a flex item). */
function button(label: string, box: Box, parent: Element): HTMLElement {
  const created = element('button', box, parent)
  created.style.display = 'block'
  text(label, created, box)
  return created
}

/** The course of the test page, emptied. */
function course(): HTMLElement {
  document.body.replaceChildren()
  return element(
    'article',
    { left: 0, top: 0, right: 800, bottom: 2000 },
    document.body,
    'course-content',
  )
}

const FORMULA = { left: 300, top: 100, right: 500, bottom: 140 }

beforeEach(() => {
  vi.spyOn(document, 'createRange').mockImplementation(() => {
    let node: Node | undefined
    return {
      selectNodeContents: (target: Node) => (node = target),
      getClientRects: () => (node ? (textBoxes.get(node) ?? []).map(rect) : []),
    } as unknown as Range
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('findCoveredContent', () => {
  it('finds nothing on a page without a course', () => {
    document.body.replaceChildren()
    expect(findCoveredContent(document)).toEqual([])
  })

  it('finds nothing when every button has a place of its own', () => {
    const area = course()
    const block = element('div', { left: 0, top: 50, right: 800, bottom: 200 }, area, 'math-block')
    button('Copier LaTeX', { left: 680, top: 160, right: 780, bottom: 190 }, block)
    text('R = 235', element('span', FORMULA, block, 'katex'), FORMULA)
    expect(findCoveredContent(document)).toEqual([])
  })

  it('names a button that lies over a formula', () => {
    const area = course()
    const block = element('div', { left: 0, top: 50, right: 800, bottom: 200 }, area, 'math-block')
    text('R = 235', element('span', FORMULA, block, 'katex'), FORMULA)
    button('Copier LaTeX', { left: 460, top: 105, right: 560, bottom: 135 }, block)
    expect(findCoveredContent(document)).toEqual([
      { button: 'Copier LaTeX', content: 'span.katex', text: 'R = 235' },
    ])
  })

  it('names a button that lies over a drawing', () => {
    const area = course()
    element('img', { left: 100, top: 300, right: 700, bottom: 700 }, area)
    button('Agrandir', { left: 600, top: 310, right: 690, bottom: 340 }, area)
    expect(findCoveredContent(document)).toEqual([{ button: 'Agrandir', content: 'img', text: '' }])
  })

  it('measures each line of a text, not the whole paragraph', () => {
    const area = course()
    const paragraph = element('p', { left: 0, top: 400, right: 800, bottom: 460 }, area)
    text('Une ligne courte', paragraph, { left: 0, top: 400, right: 200, bottom: 430 })
    button('Copier', { left: 700, top: 400, right: 790, bottom: 430 }, area)
    expect(findCoveredContent(document)).toEqual([])
  })

  it('does not count the label or the icon of a button as text to read', () => {
    const area = course()
    const copy = button('Copier', { left: 700, top: 10, right: 790, bottom: 40 }, area)
    element('svg', { left: 705, top: 15, right: 720, bottom: 35 }, copy)
    expect(findCoveredContent(document)).toEqual([])
  })

  it('does not count what its scrolling frame hides', () => {
    const area = course()
    const frame = element('div', { left: 0, top: 50, right: 600, bottom: 200 }, area)
    frame.style.overflowX = 'auto'
    const wide = { left: 0, top: 100, right: 900, bottom: 140 }
    text('une formule très longue', element('span', wide, frame), wide)
    button('Copier LaTeX', { left: 650, top: 100, right: 780, bottom: 140 }, area)
    expect(findCoveredContent(document)).toEqual([])
  })

  it('leaves out a word of the text that is itself a button, like a word explained', () => {
    const area = course()
    const paragraph = element('p', { left: 0, top: 100, right: 800, bottom: 140 }, area)
    text('La ', paragraph, { left: 0, top: 100, right: 30, bottom: 140 })
    const word = button('force', { left: 25, top: 100, right: 80, bottom: 140 }, paragraph)
    word.style.display = 'inline'
    expect(findCoveredContent(document)).toEqual([])
  })

  it('leaves out a hidden button and boxes that only touch', () => {
    const area = course()
    text('R = 235', element('span', FORMULA, area), FORMULA)
    const hidden = button('Copier', FORMULA, area)
    hidden.style.visibility = 'hidden'
    button('Code', { left: 500, top: 100, right: 560, bottom: 140 }, area)
    expect(findCoveredContent(document)).toEqual([])
  })
})
