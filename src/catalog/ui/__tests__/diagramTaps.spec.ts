import { describe, expect, it } from 'vitest'
import { guardTaps } from '../diagramCards.ts'

const SVG = 'http://www.w3.org/2000/svg'

function layer(): { svg: SVGSVGElement; link: SVGAElement } {
  const svg = document.createElementNS(SVG, 'svg') as SVGSVGElement
  svg.setAttribute('class', 'diagram-links')
  const link = document.createElementNS(SVG, 'a') as SVGAElement
  link.setAttribute('href', '/site-cours/cours/maths/algo')
  link.append(document.createElementNS(SVG, 'rect'))
  svg.append(link)
  document.body.append(svg)
  guardTaps(svg)
  return { svg, link }
}

function pointer(type: string, x: number, y: number, pointerType: string): Event {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  return event
}

/** Plays a gesture on the link and tells whether its click would open the course. */
function opens(link: SVGAElement, pointerType: string, moveTo: number, pressMs = 80): boolean {
  const down = pointer('pointerdown', 100, 100, pointerType)
  link.dispatchEvent(down)
  link.dispatchEvent(pointer('pointermove', 100, moveTo, pointerType))
  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  // The finger stayed on the box for `pressMs`.
  Object.defineProperty(click, 'timeStamp', { value: down.timeStamp + pressMs })
  return link.dispatchEvent(click)
}

describe('clickable boxes of a diagram on a touch screen', () => {
  it('opens the course on a short tap', () => {
    const { svg, link } = layer()
    expect(opens(link, 'touch', 104)).toBe(true)
    svg.remove()
  })

  it('opens nothing when the finger was put on a box to scroll the page', () => {
    const { svg, link } = layer()
    expect(opens(link, 'touch', 160)).toBe(false)
    svg.remove()
  })

  it('opens nothing when the finger stays long on a box', () => {
    const { svg, link } = layer()
    expect(opens(link, 'touch', 100, 700)).toBe(false)
    svg.remove()
  })

  it('opens nothing when the browser takes the touch over for a scroll', () => {
    const { svg, link } = layer()
    link.dispatchEvent(pointer('pointerdown', 100, 100, 'touch'))
    link.dispatchEvent(pointer('pointercancel', 100, 100, 'touch'))
    expect(link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(
      false,
    )
    svg.remove()
  })

  it('leaves the mouse alone: a click opens the course', () => {
    const { svg, link } = layer()
    expect(opens(link, 'mouse', 160)).toBe(true)
    svg.remove()
  })
})
