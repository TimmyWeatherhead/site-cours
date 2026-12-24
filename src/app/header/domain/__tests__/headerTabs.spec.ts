import { describe, expect, it } from 'vitest'
import { homeTabs } from '../../../home/homeTabs.ts'
import { HEADER_TABS, headerTabs, tabOfRoute } from '../headerTabs.ts'
import { tabInitial } from '../tabNameFit.ts'

describe('headerTabs', () => {
  it('names the tabs of the home page, then the page « Projet industriel »', () => {
    const tabs = homeTabs({ careers: true })
    expect(headerTabs(tabs).slice(0, tabs.length)).toEqual(tabs)
    expect(headerTabs(tabs).slice(-1)[0]?.route).toBe('/projet-industriel')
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
    expect(tabOfRoute('careers', headerTabs(homeTabs({ careers: true }))).label).toBe('Métiers')
    expect(tabOfRoute('careers', headerTabs(homeTabs({ careers: false }))).label).toBe('Cours')
  })

  it('gives each name its own initial, so that ~/I: is never mistaken for another tab', () => {
    const initials = HEADER_TABS.map((tab) => tabInitial(tab.label))
    expect(new Set(initials).size).toBe(initials.length)
  })
})
