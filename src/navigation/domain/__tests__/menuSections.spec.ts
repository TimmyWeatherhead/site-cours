import { describe, expect, it } from 'vitest'
import router from '../../../router/index.ts'
import { MAIN_ENTRIES } from '../mainNav.ts'
import { helpsProjects, PAGES_UNDER_MORE, pagesUnderThePlan } from '../menuSections.ts'

/** Routes that need a value (a course, a subject, a school year) or catch what is left. */
const ROUTES_WITH_A_VALUE = new Set(['course', 'subject', 'grade', 'not-found'])

describe('menu links', () => {
  it('reach every page of the site that needs no value', () => {
    const reached = new Set([...MAIN_ENTRIES, ...PAGES_UNDER_MORE].map((link) => link.route))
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
