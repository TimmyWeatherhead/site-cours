import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import { exerciseIndexSourceKey, trainingStoreKey } from '../app/training/trainingDependencies.ts'
import type { ContentRepository } from '../catalog/application/ports/contentRepository.ts'
import { contentRepositoryKey } from '../catalog/ui/contentRepository.ts'

enableAutoUnmount(afterEach)

async function mountApp(provided: Record<symbol, unknown> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<p>Page</p>' } },
      { path: '/cours/:id(.*)', component: { template: '<p>Cours</p>' } },
      { path: '/recherche', component: { template: '<p>Recherche</p>' } },
      { path: '/reviser', component: { template: '<p>Réviser</p>' } },
    ],
  })
  await router.push('/')
  const repository: ContentRepository = {
    loadCatalog: () =>
      Object.getOwnPropertySymbols(provided).length > 0
        ? Promise.reject(new Error('offline'))
        : new Promise(() => {}),
    loadCourse: () => new Promise(() => {}),
  }
  const app = mount(App, {
    global: {
      plugins: [router],
      provide: { [contentRepositoryKey as symbol]: repository, ...provided },
    },
  })
  await flushPromises()
  return { app, router }
}

function stubScreen(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: wide,
    addEventListener() {},
    removeEventListener() {},
  }))
}

/** The menu of the courses is on their pages only. */
async function mountCourse(provided: Record<symbol, unknown> = {}) {
  const mounted = await mountApp(provided)
  await mounted.router.push('/cours/informatique/python/poo')
  await flushPromises()
  return mounted
}

describe('App', () => {
  it('shows the name of the site, the entries, the settings, then the current page', async () => {
    stubScreen(true)
    const { app } = await mountApp()
    expect(app.find('header .site-name-link').text()).toBe('Timmy Weatherhead')
    expect(app.find('header .site-name-link .site-logo svg').attributes('aria-hidden')).toBe('true')
    const entries = app.findAll('header .main-nav .main-entry')
    expect(entries.map((entry) => entry.attributes('href'))).toEqual([
      '/',
      '/s-entrainer',
      '/reviser',
      '/recherche',
      '/projet-industriel',
    ])
    expect(app.find('header .main-nav .more-button').text()).toBe('Plus')
    expect(app.findAll('.main-nav')).toHaveLength(1)
    expect(app.find('header button[data-setting="theme"]').exists()).toBe(true)
    expect(app.find('.site-content > :not(footer)').text()).toBe('Page')
    expect(app.find('footer').exists()).toBe(true)
    vi.unstubAllGlobals()
  })

  it('moves the entries to a bar at the bottom of small screens, out of the header', async () => {
    stubScreen(false)
    const { app } = await mountApp()
    expect(app.find('header .main-nav').exists()).toBe(false)
    expect(app.findAll('.main-nav.bar')).toHaveLength(1)
    vi.unstubAllGlobals()
  })

  it('has the menu of the courses on their pages only', async () => {
    stubScreen(true)
    const { app, router } = await mountApp()
    expect(app.find('aside#catalogue').exists()).toBe(false)
    expect(app.find('.menu-button').exists()).toBe(false)
    expect(app.find('.site-body').classes()).toContain('without-sidebar')
    await router.push('/cours/informatique/python/poo')
    await flushPromises()
    expect(app.find('aside#catalogue nav[aria-label="Catalogue"]').exists()).toBe(true)
    expect(app.find('.menu-button').attributes('aria-label')).toBe('Menu des cours')
    expect(app.find('.site-body').classes()).not.toContain('without-sidebar')
    vi.unstubAllGlobals()
  })

  it('carries the number of exercises to do today on « Réviser »', async () => {
    const mark = { mark: 'again', markedAt: '2026-01-01T09:00:00.000Z' } as const
    const { app } = await mountApp({
      [trainingStoreKey as symbol]: {
        loadMarks: () => ({ 'c#a': mark, 'c#b': mark }),
        loadSession: () => undefined,
      },
      [exerciseIndexSourceKey as symbol]: {
        loadExerciseIndex: () => Promise.reject(new Error('offline')),
      },
    })
    expect(app.find('.main-nav a[href="/reviser"]').text()).toMatch(
      /^Réviser\s*2\s*exercices à refaire aujourd'hui$/,
    )
  })

  it('keeps the header at the top while the page scrolls, and shares its height', async () => {
    const style = readFileSync('src/App.vue', 'utf8')
    expect(style).toMatch(/\.site-header\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;/)
    const spy = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64)
    const { app } = await mountApp()
    expect(document.documentElement.style.getPropertyValue('--header-height')).toBe('64px')
    spy.mockRestore()
    app.unmount()
  })

  it('tucks the header away on small screens when scrolling down, and brings it back when scrolling up', async () => {
    const wide = { matches: false }
    vi.stubGlobal('matchMedia', (query: string) => ({
      media: query,
      get matches() {
        return wide.matches
      },
      addEventListener() {},
      removeEventListener() {},
    }))
    const { app } = await mountApp()
    const header = app.find('header')
    async function scrollTo(y: number) {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
      window.dispatchEvent(new Event('scroll'))
      await flushPromises()
    }

    await scrollTo(400)
    expect(header.classes()).toContain('tucked')
    // The entries at the bottom of the screen follow the header.
    expect(app.find('.main-nav.bar').classes()).toContain('tucked')
    await scrollTo(380)
    expect(header.classes()).not.toContain('tucked')
    expect(app.find('.main-nav.bar').classes()).not.toContain('tucked')

    // A keyboard reader reaching a header link gets the header back.
    await scrollTo(800)
    await header.find('a').trigger('focusin')
    expect(header.classes()).not.toContain('tucked')

    wide.matches = true
    await scrollTo(1600)
    expect(header.classes()).not.toContain('tucked')

    const style = readFileSync('src/App.vue', 'utf8')
    expect(style).toMatch(/\.site-header\.tucked\s*\{[^}]*transform:\s*translateY\(-100%\)/)
    expect(style).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*\.site-header\s*\{[^}]*transition:\s*none/,
    )
    vi.unstubAllGlobals()
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    app.unmount()
  })

  it('keeps the header shown when its height changes and shifts the page', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      media: query,
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }))
    let height = 64
    const spy = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(() => height)
    const { app } = await mountApp()
    const header = app.find('header')
    async function scrollTo(y: number) {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
      window.dispatchEvent(new Event('scroll'))
      await flushPromises()
    }

    await scrollTo(2000)
    expect(header.classes()).toContain('tucked')
    await scrollTo(1820)
    expect(header.classes()).not.toContain('tucked')
    // A larger text size: the header grows and the browser shifts the page down.
    height = 122
    await scrollTo(1878)
    expect(header.classes()).not.toContain('tucked')
    // The reader then scrolls down: the header slides away as usual.
    await scrollTo(1960)
    expect(header.classes()).toContain('tucked')

    spy.mockRestore()
    vi.unstubAllGlobals()
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    app.unmount()
  })

  it('starts with a link that skips straight to the content', async () => {
    const { app } = await mountApp()
    const first = app.find('a, button')
    expect(first.text()).toBe('Aller au contenu')
    expect(first.attributes('href')).toBe('#contenu')
    const target = app.find('#contenu')
    expect(target.attributes('tabindex')).toBe('-1')
    expect(target.text()).toContain('Page')
  })

  it('opens and closes the catalog menu with its button on small screens', async () => {
    stubScreen(false)
    const { app } = await mountCourse()
    const button = app.find('header button[aria-controls="catalogue"]')
    expect(button.classes()).toContain('menu-button')
    expect(button.attributes('aria-label')).toBe('Menu des cours')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(app.find('aside#catalogue').classes()).not.toContain('open')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(app.find('aside#catalogue').classes()).toContain('open')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
    vi.unstubAllGlobals()
  })

  it('closes the catalog menu once a course is chosen on small screens', async () => {
    stubScreen(false)
    const { app, router } = await mountCourse()
    await app.find('header button[aria-controls="catalogue"]').trigger('click')

    await router.push('/cours/informatique/python/heritage')
    await flushPromises()
    expect(app.find('aside#catalogue').classes()).not.toContain('open')
    vi.unstubAllGlobals()
  })

  it('closes the drawer on small screens with a tap beside it or the Escape key', async () => {
    stubScreen(false)
    const { app } = await mountCourse()
    const button = app.find('header button.menu-button')
    expect(app.find('.drawer-backdrop').exists()).toBe(false)

    await button.trigger('click')
    const backdrop = app.find('.drawer-backdrop')
    expect(backdrop.attributes('aria-hidden')).toBe('true')
    await backdrop.trigger('click')
    expect(app.find('aside#catalogue').classes()).not.toContain('open')

    await button.trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(app.find('aside#catalogue').classes()).not.toContain('open')
    vi.unstubAllGlobals()
  })

  it('locks the page behind the open drawer on small screens, so the course cannot scroll', async () => {
    stubScreen(false)
    const { app, router } = await mountCourse()
    const root = document.documentElement
    expect(root.classList.contains('menu-locked')).toBe(false)
    await app.find('header button.menu-button').trigger('click')
    expect(root.classList.contains('menu-locked')).toBe(true)
    await router.push('/cours/informatique/python/heritage')
    await flushPromises()
    expect(root.classList.contains('menu-locked')).toBe(false)
    expect(readFileSync('src/app/styles/base.css', 'utf8')).toMatch(
      /html\.menu-locked\s*\{[^}]*overflow:\s*hidden/,
    )
    vi.unstubAllGlobals()
  })

  it('never locks the page on wide screens, where the side bar sits beside it', async () => {
    stubScreen(true)
    await mountCourse()
    expect(document.documentElement.classList.contains('menu-locked')).toBe(false)
    vi.unstubAllGlobals()
  })

  it('opens the drawer across the whole width of a smartphone', () => {
    const style = readFileSync('src/App.vue', 'utf8')
    expect(style).toMatch(
      /@media \(max-width: 39\.99rem\)\s*\{\s*\.site-sidebar\s*\{[^}]*width:\s*100%/,
    )
  })

  it('slides the drawer in from the left on small screens, under the header', () => {
    const style = readFileSync('src/App.vue', 'utf8')
    const drawer =
      /@media \(max-width: 63\.99rem\)\s*\{\s*\.site-sidebar\s*\{([^}]*)\}/.exec(style)?.[1] ?? ''
    expect(drawer).toMatch(/position:\s*fixed/)
    expect(drawer).toMatch(/top:\s*var\(--header-height/)
    expect(drawer).toMatch(/transform:\s*translateX\(-100%\)/)
    expect(style).toMatch(/\.site-sidebar\.open\s*\{[^}]*transform:\s*none/)
  })

  it('hides and shows the side bar with its button on wide screens, and leaves it as chosen', async () => {
    stubScreen(true)
    const { app, router } = await mountCourse()
    const button = app.find('header button[aria-controls="catalogue"]')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(app.find('aside#catalogue').classes()).toContain('open')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(app.find('.site-body').classes()).toContain('without-sidebar')

    await button.trigger('click')
    await router.push('/cours/informatique/python/heritage')
    await flushPromises()
    expect(app.find('aside#catalogue').classes()).toContain('open')
    expect(app.find('.site-body').classes()).not.toContain('without-sidebar')
    vi.unstubAllGlobals()
  })
})
