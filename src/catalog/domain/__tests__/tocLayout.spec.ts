import { describe, expect, it } from 'vitest'
import { tocFitsBeside } from '../tocLayout.ts'

/** Width of the side menu (App.vue) and of a scroll bar, in rem. */
const MENU = 17
const SCROLL_BAR = 1

describe('tocFitsBeside', () => {
  it.each([
    [1280, true],
    [1440, true],
    [1024, false],
    [768, false],
    [390, false],
  ])('on a screen of %i px with the menu open: %s', (width, beside) => {
    const menu = width >= 1024 ? MENU : 0
    expect(tocFitsBeside(width / 16 - menu - SCROLL_BAR)).toBe(beside)
  })

  it('takes the room of the menu once closed', () => {
    expect(tocFitsBeside(1024 / 16 - SCROLL_BAR)).toBe(true)
  })
})
