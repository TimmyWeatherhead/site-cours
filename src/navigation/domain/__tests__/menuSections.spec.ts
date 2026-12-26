import { describe, expect, it } from 'vitest'
import { SEARCH_ROUTE } from '../../../catalog/application/contentPaths.ts'
import router from '../../../router/index.ts'
import {
  ABOUT_LINKS,
  REVIEW_LINK,
  SITE_LINKS,
  TIMMY_HOME_LINK,
  TRAINING_LINK,
  siteMenuLinks,
} from '../menuSections.ts'

/** Routes that need a value (a course, a subject, a school year) or catch what is left. */
const ROUTES_WITH_A_VALUE = new Set(['course', 'subject', 'grade', 'not-found'])
/** The pages the header leads to, on every screen (App.vue). */
const HEADER_ROUTES = [SEARCH_ROUTE]

describe('menu links', () => {
  it('reach, with those of the header, every page of the site that needs no value', () => {
    const reached = new Set([
      ...HEADER_ROUTES,
      ...[...SITE_LINKS, TRAINING_LINK, REVIEW_LINK, ...ABOUT_LINKS].map((link) => link.route),
    ])
    const pages = router
      .getRoutes()
      .filter((route) => !ROUTES_WITH_A_VALUE.has(String(route.name)))
      .map((route) => route.path)
    for (const page of pages) expect(reached, `${page}`).toContain(page)
  })

  it('do not repeat the search, already in the header', () => {
    const routes = [...SITE_LINKS, TRAINING_LINK, REVIEW_LINK].map((link) => link.route)
    for (const route of HEADER_ROUTES) expect(routes).not.toContain(route)
  })

  it("name Timmy's home page apart from the pages of the course site", () => {
    expect(TIMMY_HOME_LINK).toEqual({ address: '/', label: 'Accueil de Timmy' })
  })

  it('leave Métiers out when the admin switched the page off', () => {
    const labels = (careers: boolean) => siteMenuLinks({ careers }).map((link) => link.label)
    expect(labels(true)).toEqual(['Cours', 'Parcours', 'Métiers', 'Indus'])
    expect(labels(false)).toEqual(['Cours', 'Parcours', 'Indus'])
  })
})
