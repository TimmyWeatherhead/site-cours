import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { ReleaseNotes } from '../../domain/releaseNotes.ts'
import type { UpdateSheet as Sheet } from '../siteUpdates.ts'
import UpdateSheet from '../UpdateSheet.vue'

const notes: ReleaseNotes = {
  courses: [
    { id: 'physique/meca/forces', title: 'Les forces', path: false, change: 'added' },
    { id: 'maths/parcours/progression', title: 'Progression', path: true, change: 'updated' },
  ],
  site: true,
  count: 3,
}

function mountSheet(props: { sheet: Sheet }) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)', component: { template: '<p />' } }],
  })
  return mount(UpdateSheet, { props, global: { plugins: [router] } })
}

describe('UpdateSheet', () => {
  it('lists what a newer publication brings and offers to update or wait', async () => {
    const sheet = mountSheet({
      sheet: {
        kind: 'update',
        notes,
        online: { version: 'v2', site: { commit: 's', date: null }, courses: [] },
      },
    })
    expect(sheet.find('h2').text()).toBe('Nouveautés')
    expect(sheet.findAll('.update-line').map((line) => line.text())).toEqual([
      'nouveau coursLes forces',
      'parcours mis à jourProgression',
      'le site lui-même a changé : présentation, réglages ou corrections',
    ])
    const buttons = sheet.findAll('button')
    expect(buttons.map((button) => button.text())).toEqual(['Mettre à jour', 'Plus tard'])
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')
    expect(Object.keys(sheet.emitted())).toEqual(expect.arrayContaining(['update', 'later']))
  })

  it('after a visit, tells what changed and links to the courses', async () => {
    const sheet = mountSheet({ sheet: { kind: 'visit', notes } })
    expect(sheet.text()).toContain('depuis ta dernière visite')
    expect(sheet.find('a').attributes('href')).toBe('/cours/physique/meca/forces')
    await sheet.find('button').trigger('click')
    expect(sheet.emitted('dismiss')).toHaveLength(1)
  })

  it('shows only the first lines and counts the others', () => {
    const many: ReleaseNotes = {
      courses: Array.from({ length: 11 }, (_, index) => ({
        id: `c/${index}`,
        title: `Cours ${index}`,
        path: false,
        change: 'updated' as const,
      })),
      site: false,
      count: 11,
    }
    const sheet = mountSheet({ sheet: { kind: 'visit', notes: many } })
    expect(sheet.findAll('.update-line')).toHaveLength(8)
    expect(sheet.text()).toContain('et 3 autres')
  })

  it('explains how to update by hand when the update failed', () => {
    const sheet = mountSheet({ sheet: { kind: 'failed' } })
    expect(sheet.text()).toContain("La mise à jour n'a pas pu se faire")
    expect(sheet.text()).toContain('iPhone')
    expect(sheet.text()).toContain('ordinateur')
  })

  it('shows nothing when hidden', () => {
    expect(
      mountSheet({ sheet: { kind: 'hidden' } })
        .find('.update-sheet')
        .exists(),
    ).toBe(false)
  })
})
