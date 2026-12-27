import { flushPromises, mount } from '@vue/test-utils'
import axe from 'axe-core'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import MoreMenu from '../MoreMenu.vue'

const catalog = {
  schemaVersion: 1,
  subjects: [{ id: 'physique', name: 'Physique', chapters: [] }],
  grades: [],
}

async function mountMenu(loadCatalog: () => Promise<unknown> = () => Promise.resolve(catalog)) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:page(.*)', component: { template: '<p />' } }],
  })
  await router.push('/')
  const menu = mount(MoreMenu, {
    attachTo: document.body,
    global: {
      plugins: [router],
      provide: { [contentRepositoryKey as symbol]: { loadCatalog } },
    },
  })
  await flushPromises()
  const button = menu.get('.more-button')
  return { menu, router, button, opened: () => button.attributes('aria-expanded') === 'true' }
}

describe('MoreMenu', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('leads to the subjects and to the other pages', async () => {
    const { menu, button, opened } = await mountMenu()
    expect(opened()).toBe(false)
    await button.trigger('click')
    expect(opened()).toBe(true)
    expect(menu.findAll('.panel a').map((link) => link.text())).toEqual(
      expect.arrayContaining(['Physique', 'Parcours', 'Projet industriel', 'Tips', 'Mes données']),
    )
    expect((await axe.run(menu.element)).violations).toEqual([])
    menu.unmount()
  })

  it('closes when a page is chosen', async () => {
    const { menu, router, button, opened } = await mountMenu()
    await button.trigger('click')
    await menu.get('a[href="/parcours"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/parcours')
    expect(opened()).toBe(false)
    menu.unmount()
  })

  it('closes on a press elsewhere, and with Escape, which gives the focus back', async () => {
    const { menu, button, opened } = await mountMenu()
    await button.trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(opened()).toBe(false)
    await button.trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(opened()).toBe(false)
    expect(document.activeElement).toBe(button.element)
    menu.unmount()
  })

  it('still shows the pages without the catalog', async () => {
    const { menu } = await mountMenu(() => Promise.reject(new Error('offline')))
    expect(menu.findAll('.panel ul')).toHaveLength(1)
    menu.unmount()
  })
})
