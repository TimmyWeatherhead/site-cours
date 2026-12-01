import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'

describe('App', () => {
  it('shows the page of the current route', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<p>Page</p>' } }],
    })
    await router.push('/')
    const app = mount(App, { global: { plugins: [router] } })
    await flushPromises()
    expect(app.text()).toBe('Page')
  })
})
