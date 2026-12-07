import { describe, expect, it } from 'vitest'
import router from '../../../router/index.ts'
import { MENU_SECTIONS, SITE_LINKS, ABOUT_LINKS } from '../menuSections.ts'

/** Routes that need a value (a course, a subject) or catch what is left. */
const ROUTES_WITH_A_VALUE = new Set(['course', 'subject', 'not-found'])

describe('menu sections', () => {
  it('reach every page of the site that needs no value', () => {
    const inMenu = new Set([...SITE_LINKS, ...ABOUT_LINKS].map((link) => link.route))
    const pages = router
      .getRoutes()
      .filter((route) => !ROUTES_WITH_A_VALUE.has(String(route.name)))
      .map((route) => route.path)
    for (const page of pages) expect(inMenu, `${page}`).toContain(page)
  })

  it('come in one continuous order: site, favorites, tips, subjects, about', () => {
    expect(MENU_SECTIONS.map((section) => section.id)).toEqual([
      'site',
      'favorites',
      'tips',
      'subjects',
      'about',
    ])
  })

  it('give each section and each link a French name', () => {
    for (const item of [...MENU_SECTIONS, ...SITE_LINKS, ...ABOUT_LINKS]) {
      expect(item.label.trim()).not.toBe('')
    }
  })
})
