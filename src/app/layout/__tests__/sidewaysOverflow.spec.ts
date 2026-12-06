import { describe, expect, it } from 'vitest'
import { findSidewaysOverflow } from '../sidewaysOverflow.ts'

const WIDTH = 360

/** An element of the page whose box goes from `left` to `right`. */
function box(
  tag: string,
  left: number,
  right: number,
  parent: Element = document.body,
): HTMLElement {
  const element = document.createElement(tag)
  element.textContent = `${tag} de ${left} à ${right}`
  element.getBoundingClientRect = () => ({ left, right, width: right - left }) as DOMRect
  parent.append(element)
  return element
}

/** The page of the test, emptied. */
function page(): Document {
  document.body.replaceChildren()
  return document
}

describe('findSidewaysOverflow', () => {
  it('finds nothing on a page that fits the screen', () => {
    const doc = page()
    box('p', 16, 344, doc.body)
    expect(findSidewaysOverflow(doc, WIDTH)).toEqual([])
  })

  it('names an element that goes past the right edge, which lets the page slide sideways', () => {
    const doc = page()
    const formula = box('span', 96, 409, doc.body)
    formula.className = 'katex'
    expect(findSidewaysOverflow(doc, WIDTH)).toEqual([
      { element: 'span.katex', left: 96, right: 409, text: 'span de 96 à 409' },
    ])
  })

  it('also finds one that goes past the left edge', () => {
    const doc = page()
    box('div', -20, 300, doc.body)
    expect(findSidewaysOverflow(doc, WIDTH)).toHaveLength(1)
  })

  it('names only the outermost element, not each of its pieces', () => {
    const doc = page()
    const outer = box('span', 96, 409, doc.body)
    box('span', 200, 409, outer)
    expect(findSidewaysOverflow(doc, WIDTH)).toHaveLength(1)
  })

  it('leaves out what scrolls inside its own frame, like a wide table or code block', () => {
    const doc = page()
    const frame = box('div', 16, 344, doc.body)
    frame.style.overflowX = 'auto'
    box('table', 16, 900, frame)
    expect(findSidewaysOverflow(doc, WIDTH)).toEqual([])
  })

  it('leaves out the menu drawer waiting off screen, and what it holds', () => {
    const doc = page()
    const drawer = box('aside', -360, 0, doc.body)
    drawer.style.position = 'fixed'
    box('nav', -360, 0, drawer)
    expect(findSidewaysOverflow(doc, WIDTH)).toEqual([])
  })

  it('leaves out what is not shown', () => {
    const doc = page()
    box('span', 0, 0, doc.body)
    expect(findSidewaysOverflow(doc, WIDTH)).toEqual([])
  })

  it('keeps the start of a long text only', () => {
    const doc = page()
    const long = box('p', 0, 500, doc.body)
    long.textContent = 'x'.repeat(200)
    expect(findSidewaysOverflow(doc, WIDTH)[0]?.text).toHaveLength(60)
  })
})
