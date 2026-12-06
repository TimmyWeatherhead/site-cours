import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import HeaderTabName from '../HeaderTabName.vue'

const Empty = { template: '<div />' }

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Empty },
      { path: '/parcours', name: 'paths', component: Empty },
      { path: '/metiers', name: 'careers', component: Empty },
    ],
  })
  await router.push(path)
  const wrapper = mount(HeaderTabName, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

describe('HeaderTabName', () => {
  it('lays the three tab names in the same cell, so changing tab never moves the header', async () => {
    const wrapper = await mountAt('/parcours')
    const names = wrapper.findAll('.tab-name')
    expect(names.map((name) => name.find('.words-short').text())).toEqual([
      'Cours',
      'Parcours',
      'Métiers',
    ])
    expect(wrapper.findAll('.tab-name.current')).toHaveLength(1)
    expect(wrapper.find('.tab-name.current .words-long').text()).toBe('Tous les parcours')
    expect(wrapper.attributes('href')).toBe('/parcours')
  })

  it('names the courses tab on any other page', async () => {
    const wrapper = await mountAt('/')
    expect(wrapper.find('.tab-name.current .words-short').text()).toBe('Cours')
    expect(wrapper.find('.tab-name.current .prompt').attributes('aria-hidden')).toBe('true')
  })
})
