import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import SiteName from '../SiteName.vue'

// The logo turns on a timer: left mounted, it would tick after the end of the tests.
enableAutoUnmount(afterEach)

async function mountName(name?: string) {
  const router = createRouter({
    // Under the address of the published site, a link of the router would lead to /site-cours/.
    history: createMemoryHistory('/site-cours/'),
    routes: [{ path: '/', name: 'home', component: { template: '<div />' } }],
  })
  await router.push('/')
  return mount(SiteName, {
    props: name === undefined ? {} : { name },
    global: { plugins: [router] },
  })
}

describe('SiteName', () => {
  it('writes the name of the site from config/site.json, not the author of the courses', async () => {
    const name = await mountName()
    expect(name.text()).toBe('Timmy Weatherhead')
    expect(name.text()).not.toContain('Marklhor')
  })

  it('writes the first name light and the rest bold', async () => {
    const name = await mountName('Timmy Weatherhead')
    expect(name.find('.first').text()).toBe('Timmy')
    expect(name.find('.last').text()).toBe('Weatherhead')
  })

  it("leads to Timmy's home page, out of the course site", async () => {
    const name = await mountName('Timmy Weatherhead')
    const link = name.find('a')
    expect(link.attributes('href')).toBe('/')
    expect(link.attributes('aria-label')).toBe('Accueil : Timmy Weatherhead')
  })

  it('writes a single-word name all bold', async () => {
    const name = await mountName('Timmy')
    expect(name.find('.first').exists()).toBe(false)
    expect(name.find('.last').text()).toBe('Timmy')
  })
})
