import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { toPublication, type PublishedCourse } from '../../domain/sitePublication.ts'
import SiteUpdates from '../SiteUpdates.vue'

const course = (id: string): PublishedCourse => ({
  id: `maths/${id}`,
  title: `Cours ${id}`,
  updatedAt: '2026-12-01',
  path: false,
})
const BUILT_AT = '2026-12-27T10:00:00Z'
const online = toPublication({
  builtAt: BUILT_AT,
  commit: 'abc',
  courses: [course('a'), course('b')],
})

async function open(shown = online.version) {
  document.head.innerHTML = `<meta name="publication" content="${shown}">`
  const page = { template: '<p />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)*', component: page }],
  })
  const site = mount(SiteUpdates, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
  await flushPromises()
  const root = site.element.shadowRoot!
  return { site, router, root, text: () => root.querySelector('section')?.textContent ?? '' }
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(online)),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('tells a visitor of before the component what changed, and opens a course in the site', async () => {
  localStorage.setItem(
    'site-cours.publication-vue',
    JSON.stringify({
      schemaVersion: 1,
      version: '0a1b2c3d',
      site: { commit: 'abc', date: null },
      courses: [course('a')],
    }),
  )
  const { site, router, root, text } = await open()
  expect(text()).toContain('nouveau coursCours b')
  expect(text()).not.toContain('Cours a')
  root.querySelector('a')!.dispatchEvent(new MouseEvent('click', { cancelable: true }))
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/cours/maths/b'))
  site.unmount()
})

it('announces a newer publication with the words of the site', async () => {
  const { site, text } = await open(online.version - 1)
  expect(text()).toContain('Une nouvelle version du site est en ligne.')
  site.unmount()
})
