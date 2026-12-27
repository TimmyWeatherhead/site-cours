import { describe, expect, it } from 'vitest'
import { LEGAL_ROUTE } from '../../../catalog/application/contentPaths.ts'
import router from '../../../router/index.ts'
import { MAIN_ENTRIES } from '../mainNav.ts'
import { helpsProjects, PAGES_UNDER_THE_PLAN, pagesUnderThePlan } from '../menuSections.ts'

/** Routes that need a value (a course, a subject, a school year) or catch what is left. */
const ROUTES_WITH_A_VALUE = new Set(['course', 'subject', 'grade', 'not-found'])
/** The page the footer leads to, on every page (SiteFooter.vue). */
const FOOTER_ROUTES = [LEGAL_ROUTE]

describe('menu links', () => {
  it('reach, with those of the footer, every page of the site that needs no value', () => {
    const reached = new Set([
      ...FOOTER_ROUTES,
      ...[...MAIN_ENTRIES, ...PAGES_UNDER_THE_PLAN].map((link) => link.route),
    ])
    const pages = router
      .getRoutes()
      .filter((route) => !ROUTES_WITH_A_VALUE.has(String(route.name)))
      .map((route) => route.path)
    for (const page of pages) expect(reached, `${page}`).toContain(page)
  })

  it('leave Métiers out when the admin switched the page off', () => {
    const labels = (careers: boolean) => pagesUnderThePlan({ careers }).map((link) => link.label)
    expect(labels(true)).toEqual(['Parcours', 'Métiers', 'Projet industriel'])
    expect(labels(false)).toEqual(['Parcours', 'Projet industriel'])
  })

  it('lead to the industrial project from the subjects that help to run one', () => {
    const subjects = ['conception-industrielle', 'management-de-projet', 'mathematiques']
    expect(subjects.filter(helpsProjects)).toEqual(subjects.slice(0, 2))
  })
})
