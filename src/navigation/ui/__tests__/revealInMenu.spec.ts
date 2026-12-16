import { afterEach, describe, expect, it, vi } from 'vitest'
import { revealInMenu } from '../revealInMenu.ts'

function rect(top: number, bottom: number): DOMRect {
  return { top, bottom } as DOMRect
}

function menuWith(overflowY: string) {
  const box = document.createElement('aside')
  box.style.overflowY = overflowY
  const link = document.createElement('a')
  box.append(link)
  document.body.append(box)
  box.getBoundingClientRect = () => rect(100, 500)
  link.getBoundingClientRect = () => rect(700, 730)
  return { box, link }
}

describe('revealInMenu', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('scrolls the menu that scrolls on its own until the course shows', () => {
    const { box, link } = menuWith('auto')
    revealInMenu(link)
    expect(box.scrollTop).toBe(230)
  })

  it('never moves the page when the menu scrolls with it', () => {
    const { box, link } = menuWith('visible')
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    revealInMenu(link)
    expect(box.scrollTop).toBe(0)
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
