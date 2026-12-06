import { describe, expect, it } from 'vitest'
import { HOME_TABS, pathChapters, tabOfRoute } from '../homeTabs.ts'

describe('HOME_TABS', () => {
  it('lists Cours, Parcours and Métiers, each with its address', () => {
    expect(HOME_TABS.map((tab) => [tab.label, tab.route])).toEqual([
      ['Cours', '/'],
      ['Parcours', '/parcours'],
      ['Métiers', '/metiers'],
    ])
  })
})

describe('tabOfRoute', () => {
  it('names the tab of the page, the courses for every other page', () => {
    expect(tabOfRoute('paths').label).toBe('Parcours')
    expect(tabOfRoute('careers').label).toBe('Métiers')
    expect(tabOfRoute('course').label).toBe('Cours')
    expect(tabOfRoute(undefined).label).toBe('Cours')
  })
})

describe('pathChapters', () => {
  it('keeps the path chapters of each subject, and the subjects that have one', () => {
    const chapter = (id: string) => ({ id, name: id, description: null, courses: [] })
    const subjects = [
      {
        id: 'maths',
        name: 'Maths',
        description: null,
        chapters: [chapter('parcours'), chapter('fil-1')],
      },
      { id: 'info', name: 'Info', description: null, chapters: [chapter('python')] },
    ]
    expect(pathChapters(subjects)).toEqual([
      { id: 'maths', name: 'Maths', description: null, chapters: [chapter('parcours')] },
    ])
  })
})
