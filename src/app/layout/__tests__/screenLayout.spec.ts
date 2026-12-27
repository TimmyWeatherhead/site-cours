import { describe, expect, it } from 'vitest'
import { checkScreenLayout } from '../screenLayout.ts'

const PHONE = 360
const DESKTOP = 1440

interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** An element of the page drawn in `box`. */
function part(tag: string, attributes: Record<string, string>, { left, right, top, bottom }: Box) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  element.getBoundingClientRect = () =>
    ({ left, right, top, bottom, width: right - left, height: bottom - top }) as DOMRect
  document.body.append(element)
  return element
}

/** A page with its header, its side menu and its content, as the site draws them. */
function page(screen: number, header: Box, menu: Box, content: Box, menuStyle = '') {
  document.body.replaceChildren()
  part('header', { class: 'site-header' }, header)
  part('aside', { id: 'catalogue', style: menuStyle }, menu)
  part('main', {}, content)
  return checkScreenLayout(document, screen)
}

const phoneHeader = { left: 0, right: PHONE, top: 0, bottom: 96 }
const phoneContent = { left: 0, right: PHONE, top: 96, bottom: 2000 }
const drawer = { left: -PHONE, right: 0, top: 96, bottom: 800 }
const drawerStyle = 'position: fixed; visibility: hidden'
const wideHeader = { left: 0, right: DESKTOP, top: 0, bottom: 64 }
const column = { left: 0, right: 288, top: 64, bottom: 900 }
const wideContent = { left: 288, right: 1440, top: 64, bottom: 3000 }

describe('checkScreenLayout', () => {
  it('finds nothing wrong on a phone: header across, menu tucked away, content below', () => {
    expect(page(PHONE, phoneHeader, drawer, phoneContent, drawerStyle)).toEqual([])
  })

  it('finds nothing wrong on a wide screen: menu beside the content', () => {
    expect(page(DESKTOP, wideHeader, column, wideContent)).toEqual([])
  })

  it('says when the header does not cross the whole screen', () => {
    const header = { ...phoneHeader, right: 300 }
    expect(page(PHONE, header, drawer, phoneContent, drawerStyle)).toEqual(['header-width'])
  })

  it('says when the header is not at the top of the screen', () => {
    const header = { ...phoneHeader, top: 40, bottom: 136 }
    const content = { ...phoneContent, top: 136 }
    expect(page(PHONE, header, drawer, content, drawerStyle)).toEqual(['header-top'])
  })

  it('says when the content starts under the header, where it cannot be read', () => {
    const content = { ...phoneContent, top: 50 }
    expect(page(PHONE, phoneHeader, drawer, content, drawerStyle)).toEqual(['content-under-header'])
  })

  it('says when the content leaves the screen sideways', () => {
    const content = { ...phoneContent, right: 420 }
    expect(page(PHONE, phoneHeader, drawer, content, drawerStyle)).toEqual(['content-width'])
  })

  it('says when the drawer of a small screen shows before anyone opens it', () => {
    const shown = { ...drawer, left: 0, right: PHONE }
    expect(page(PHONE, phoneHeader, shown, phoneContent, 'position: fixed')).toEqual([
      'menu-drawer-shown',
    ])
  })

  it('says when the menu column of a wide screen covers the content', () => {
    const content = { ...wideContent, left: 200 }
    expect(page(DESKTOP, wideHeader, column, content)).toEqual(['menu-over-content'])
  })

  it('says when the menu column of a wide screen is missing', () => {
    const hidden = { ...column, right: 0 }
    expect(page(DESKTOP, wideHeader, hidden, wideContent)).toEqual(['menu-missing'])
  })

  it('says when a part of the page is missing altogether', () => {
    document.body.replaceChildren()
    expect(checkScreenLayout(document, PHONE)).toEqual(['header-missing', 'content-missing'])
  })

  it('asks for the menu on the pages of the courses only', () => {
    document.body.replaceChildren()
    part('header', { class: 'site-header' }, wideHeader)
    const main = part('main', {}, { ...wideContent, left: 0 })
    expect(checkScreenLayout(document, DESKTOP)).toEqual([])
    main.className = 'course-page'
    expect(checkScreenLayout(document, DESKTOP)).toEqual(['menu-missing'])
  })
})
