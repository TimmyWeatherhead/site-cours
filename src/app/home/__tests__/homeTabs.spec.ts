import { describe, expect, it } from 'vitest'
import { SITE_SETTINGS } from '../../../config/application/siteSettings.ts'
import { tabInitial } from '../../header/domain/tabNameFit.ts'
import { HOME_TABS, homeTabs, subjectsWithPath, tabOfRoute } from '../homeTabs.ts'

describe('homeTabs', () => {
  it('lists Cours, Parcours, Métiers and Indus, each with its address', () => {
    expect(homeTabs({ careers: true }).map((tab) => [tab.label, tab.route])).toEqual([
      ['Cours', '/'],
      ['Parcours', '/parcours'],
      ['Métiers', '/metiers'],
      ['Indus', '/projet-industriel'],
    ])
  })

  it('leaves Métiers out when the admin switched the page off', () => {
    expect(homeTabs({ careers: false }).map((tab) => tab.label)).toEqual([
      'Cours',
      'Parcours',
      'Indus',
    ])
  })

  it('follows the setting of the site (config/site.json)', () => {
    expect(HOME_TABS).toEqual(homeTabs(SITE_SETTINGS))
  })
})

describe('tabOfRoute', () => {
  it('names the tab of the page, the courses for every other page', () => {
    expect(tabOfRoute('paths').label).toBe('Parcours')
    expect(tabOfRoute('course').label).toBe('Cours')
    expect(tabOfRoute(undefined).label).toBe('Cours')
  })

  it('says ~/Indus on « Projet industriel », ~/I: when the room is short', () => {
    const tab = tabOfRoute('project-map')
    expect([tab.label, tab.longLabel]).toEqual(['Indus', 'Indus'])
    expect(tabInitial(tab.label)).toBe('I:')
  })

  it('names Métiers only while the admin publishes the page', () => {
    expect(tabOfRoute('careers', homeTabs({ careers: true })).label).toBe('Métiers')
    expect(tabOfRoute('careers', homeTabs({ careers: false })).label).toBe('Cours')
  })

  it('gives each tab its own initial, so that ~/I: is never mistaken for another', () => {
    const initials = homeTabs({ careers: true }).map((tab) => tabInitial(tab.label))
    expect(new Set(initials).size).toBe(initials.length)
  })
})

describe('subjectsWithPath', () => {
  it('keeps the subjects with a path page or with courses, not those with tips only', () => {
    const chapter = (id: string) => ({ id, name: id, description: null, courses: [] })
    const subjects = [
      {
        id: 'maths',
        name: 'Maths',
        description: null,
        chapters: [chapter('parcours'), chapter('fil-1')],
      },
      { id: 'info', name: 'Info', description: null, chapters: [chapter('python')] },
      { id: 'seul', name: 'Seul', description: null, chapters: [chapter('tips')] },
    ]
    expect(subjectsWithPath(subjects).map((subject) => subject.id)).toEqual(['maths', 'info'])
  })
})
