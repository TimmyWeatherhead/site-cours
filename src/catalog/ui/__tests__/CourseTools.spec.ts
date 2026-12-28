import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CourseTools from '../CourseTools.vue'

const source = readFileSync('src/catalog/ui/CourseTools.vue', 'utf8')

function mountTools(given: Partial<InstanceType<typeof CourseTools>['$props']> = {}) {
  return mount(CourseTools, {
    props: {
      courseId: 'gestion/safe',
      title: 'SAFe',
      guide: undefined,
      year: 'BAC+3',
      level: 'Avancé',
      minutes: 54,
      percent: 3,
      read: false,
      calculations: true,
      printable: false,
      facts: [{ icon: '#', text: 'ID : Timmy-MGT-AGI-SAFE-001' }],
      tags: ['safe'],
      ...given,
    },
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
}

describe('CourseTools', () => {
  it('says on one line the year, the reading time and how far the course is read', () => {
    const line = mountTools().find('.course-line')
    expect(line.find('.course-year').text()).toBe('BAC+3')
    expect(line.find('.reading-time').text()).toBe('≈ 54 min de lecture')
    expect(line.find('.review-percent').text()).toBe('lu à 3 %')
    const buttons = line.findAll('.course-actions > button, .course-actions > .share')
    expect(buttons.map((button) => button.text())).toEqual(['✓', '☆', '', '⋯'])
  })

  it('names its buttons, written as signs, for screen readers', () => {
    for (const button of mountTools().findAll('.course-line button')) {
      expect(button.attributes('aria-label')).toBeTruthy()
    }
  })

  it('unfolds the sheet of the course with « ⋯ », and folds it back', async () => {
    const tools = mountTools()
    const button = tools.find('.sheet-button')
    const sheet = tools.find(`[id="${button.attributes('aria-controls')}"]`)
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(sheet.classes()).not.toContain('open')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(sheet.classes()).toContain('open')
    for (const text of ['Détail des calculs', 'Niveau : Avancé', 'Timmy-MGT-AGI-SAFE-001']) {
      expect(sheet.text()).toContain(text)
    }

    await button.trigger('click')
    expect(sheet.classes()).not.toContain('open')
  })

  it('leaves out what the course does not have', () => {
    const tools = mountTools({
      year: undefined,
      level: undefined,
      minutes: undefined,
      calculations: false,
      facts: [],
      tags: [],
    })
    for (const part of ['.course-year', '.reading-time', '.course-level', '.course-facts']) {
      expect(tools.find(part).exists()).toBe(false)
    }
    expect(tools.find('.calculation-detail').exists()).toBe(false)
    expect(tools.find('.tags').exists()).toBe(false)
    expect(tools.find('.print-button').exists()).toBe(false)
  })

  it('folds the sheet on screen only: a printed course keeps its date and reference', () => {
    expect(source).toMatch(
      /@media screen \{\s*\.course-sheet:not\(\.open\) \{\s*display: none;\s*\}\s*\}/,
    )
  })
})
