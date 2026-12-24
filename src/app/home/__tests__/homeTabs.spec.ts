import { describe, expect, it } from 'vitest'
import { SITE_SETTINGS } from '../../../config/application/siteSettings.ts'
import { HOME_TABS, homeTabs, subjectsWithPath } from '../homeTabs.ts'

describe('homeTabs', () => {
  it('lists Cours, Parcours and Métiers, each with its address', () => {
    expect(homeTabs({ careers: true }).map((tab) => [tab.label, tab.route])).toEqual([
      ['Cours', '/'],
      ['Parcours', '/parcours'],
      ['Métiers', '/metiers'],
    ])
  })

  it('leaves Métiers out when the admin switched the page off', () => {
    expect(homeTabs({ careers: false }).map((tab) => tab.label)).toEqual(['Cours', 'Parcours'])
  })

  it('follows the setting of the site (config/site.json)', () => {
    expect(HOME_TABS).toEqual(homeTabs(SITE_SETTINGS))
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
