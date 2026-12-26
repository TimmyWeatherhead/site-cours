import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { HOME_TABS } from '../../home/homeTabs.ts'
import { tabInitial } from '../domain/tabNameFit.ts'
import HeaderTabName from '../HeaderTabName.vue'

const Empty = { template: '<div />' }

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Empty },
      { path: '/parcours', name: 'paths', component: Empty },
      { path: '/metiers', name: 'careers', component: Empty },
      { path: '/projet-industriel', name: 'project-map', component: Empty },
      { path: '/reviser', name: 'review', component: Empty },
      { path: '/s-entrainer', name: 'training', component: Empty },
    ],
  })
  await router.push(path)
  const wrapper = mount(HeaderTabName, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

/** Widths jsdom does not compute: the room of the link, and the names laid out in it. */
function layOut(room: number, names: number) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(0, 0, this.classList.contains('tab-names') ? names : room, 20)
  })
}

afterEach(() => vi.restoreAllMocks())

describe('HeaderTabName', () => {
  it('lays the tab names in the same cell, so changing tab never moves the header', async () => {
    const wrapper = await mountAt('/parcours')
    const names = wrapper.findAll('.tab-name')
    expect(names.map((name) => name.find('.words-short').text())).toEqual(
      HOME_TABS.map((tab) => tab.label),
    )
    expect(wrapper.findAll('.tab-name.current')).toHaveLength(1)
    expect(wrapper.find('.tab-name.current .words-long').text()).toBe('Tous les parcours')
    expect(wrapper.attributes('href')).toBe('/parcours')
  })

  it('says ~/Indus on the page « Projet industriel », and leads to it', async () => {
    const wrapper = await mountAt('/projet-industriel')
    expect(wrapper.find('.tab-name.current .words-short').text()).toBe('Indus')
    expect(wrapper.attributes('href')).toBe('/projet-industriel')
  })

  it.each([
    ['/reviser', 'Réviser', 'R:'],
    ['/s-entrainer', "S'entraîner", 'S:'],
  ])('names the page %s itself, only while it is shown', async (path, name, initial) => {
    const wrapper = await mountAt(path)
    const current = wrapper.find('.tab-name.current')
    expect(current.find('.words-long').text()).toBe(name)
    expect(current.find('.words-short').text()).toBe(name)
    expect(current.find('.words-initial').text()).toBe(initial)
    expect(wrapper.attributes('href')).toBe(path)
    await wrapper.vm.$router.push('/')
    await flushPromises()
    expect(wrapper.find('.tab-name.current .words-short').text()).toBe('Cours')
    expect(wrapper.findAll('.tab-name')).toHaveLength(HOME_TABS.length)
  })

  it('names the courses tab on any other page', async () => {
    const wrapper = await mountAt('/')
    expect(wrapper.find('.tab-name.current .words-short').text()).toBe('Cours')
    expect(wrapper.find('.tab-name.current .prompt').attributes('aria-hidden')).toBe('true')
  })

  it('shows the initial (~/C:, ~/P:) when the words would cover the site name, and says the whole name', async () => {
    layOut(50, 100)
    const wrapper = await mountAt('/parcours')
    expect(wrapper.find('.tab-names').classes()).toContain('initials')
    expect(wrapper.findAll('.words-initial').map((name) => name.text())).toEqual(
      HOME_TABS.map((tab) => tabInitial(tab.label)),
    )
    expect(wrapper.attributes('aria-label')).toBe('Parcours')
  })

  it('keeps the words, without another label, when they fit', async () => {
    layOut(100, 100)
    const wrapper = await mountAt('/parcours')
    expect(wrapper.find('.tab-names').classes()).not.toContain('initials')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
  })
})
