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

describe('App', () => {
  it('folds the search, « Réviser », the theme and the text size under a button on smartphones', async () => {
    const { app, router } = await mountApp()
    const button = app.find('header button.tools-button')
    const tools = app.find('header #outils')
    expect(button.attributes('aria-controls')).toBe('outils')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(tools.find('.search-link').exists()).toBe(true)
    expect(tools.find('.review-link').exists()).toBe(true)
    expect(tools.find('button[data-setting="theme"]').exists()).toBe(true)
    expect(tools.classes()).not.toContain('open')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(tools.classes()).toContain('open')
    // Another page folds the line again.
    await router.push('/recherche')
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('false')
    // The button and the second line exist only on smartphones.
    const css = readFileSync('src/App.vue', 'utf8')
    expect(css).toMatch(/\.tools-button\s*\{\s*display:\s*none;?\s*\}/)
    expect(css).toMatch(/\.header-tools\s*\{\s*display:\s*contents;?\s*\}/)
  })

  it('shows a link to all the courses, the settings, the catalog, then the current page', async () => {
    const { app } = await mountApp()
    const home = app.find('header a')
    expect(home.attributes('href')).toBe('/')
    // « ~/ » is decoration, hidden from screen readers.
    expect(home.find('.prompt').attributes('aria-hidden')).toBe('true')
    expect(home.find('.prompt').text()).toBe('~/')
    expect(home.find('.words-long').text()).toBe('Tous les cours')
    // On smartphones, « ~/Cours » keeps the header on one line beside the search and « Réviser ».
    expect(home.find('.words-short').text()).toBe('Cours')
    expect(readFileSync('src/app/header/HeaderTabName.vue', 'utf8')).toMatch(
      /\.words-long\s*\{\s*display:\s*none;?\s*\}\s*\.words-short\s*\{\s*display:\s*inline;?\s*\}/,
    )
    // The animated cube of the tab icon opens the catalog menu; it no longer leads home.
    expect(app.find('header .site-logo svg').attributes('aria-hidden')).toBe('true')
    expect(app.find('header .window-dots').exists()).toBe(false)
    expect(app.find('header a.home-link .site-logo').exists()).toBe(false)
    expect(app.find('header button.menu-button .site-logo').exists()).toBe(true)
    expect(app.find('header a.home-link').attributes('href')).toBe('/')
    // Besides the name of the site, which also leads home, one link to all the courses.
    expect(app.findAll('header a[href="/"]:not(.site-name-link)')).toHaveLength(1)
    expect(app.find('header .site-name-link').text()).toBe('Timmy Weatherhead')
    expect(app.find('header button[data-setting="theme"]').exists()).toBe(true)
    // The name of the site, in the middle of the header on wide screens.
    expect(readFileSync('src/App.vue', 'utf8')).toMatch(
      /<DisplaySettings \/>\s*<\/div>\s*<SiteName \/>/,
    )
    expect(app.find('aside nav[aria-label="Catalogue"]').exists()).toBe(true)
    expect(app.find('.site-content > :not(footer)').text()).toBe('Page')
    expect(app.find('footer').exists()).toBe(true)
  })

  it('offers the search from every page, next to all the courses', async () => {
    const { app, router } = await mountApp()
    const search = app.find('header a.search-link')
    // Only the magnifier shows; screen readers and the tooltip still say « Recherche ».
    expect(search.text()).toBe('')
    expect(search.attributes('aria-label')).toBe('Recherche')
    expect(search.attributes('title')).toBe('Recherche')
    expect(search.attributes('href')).toBe('/recherche')
    expect(search.find('svg').attributes('aria-hidden')).toBe('true')
    expect(search.attributes('aria-current')).toBeUndefined()

    await router.push('/recherche')
    await flushPromises()
    expect(search.attributes('aria-current')).toBe('page')
  })

  it('offers the « Réviser » page from every page, next to the search', async () => {
    const { app } = await mountApp()
    const review = app.find('header a.review-link')
    expect(review.text()).toBe('')
    expect(review.attributes('aria-label')).toBe('Réviser')
    expect(review.attributes('href')).toBe('/reviser')
  })

  it('carries the number of exercises to do today, on the tools too while folded', async () => {
    const mark = { mark: 'again', markedAt: '2026-01-01T09:00:00.000Z' } as const
    const { app, router } = await mountApp({
      [trainingStoreKey as symbol]: {
        loadMarks: () => ({ 'c#a': mark, 'c#b': mark }),
        loadSession: () => undefined,
      },
      [exerciseIndexSourceKey as symbol]: {
        loadExerciseIndex: () => Promise.reject(new Error('offline')),
      },
    })
    const review = app.find('header a.review-link')
    expect(review.find('.due-count').text()).toBe('2')
    expect(review.attributes('aria-label')).toBe("Réviser : 2 exercices à refaire aujourd'hui")
    const tools = app.find('header .tools-button')
    expect(tools.find('.due-count').text()).toBe('2')
    await tools.trigger('click')
    expect(tools.find('.due-count').exists()).toBe(false)
    await router.push('/reviser')
    await flushPromises()
    expect(review.attributes('aria-label')).toBe('Revenir à la page précédente')
  })

  it('leads back from « Réviser » to the page it was opened from', async () => {
    const { app, router } = await mountApp()
    await router.push('/cours/maths/fil-1/derivation?x=1')
    await app.find('header a.review-link').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/reviser')
    const back = app.find('header a.review-link')
    expect(back.attributes('aria-label')).toBe('Revenir à la page précédente')
    expect(back.attributes('href')).toBe('/cours/maths/fil-1/derivation?x=1')
    expect(back.classes()).toContain('on-review')
    await back.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/cours/maths/fil-1/derivation?x=1')
  })

  it('leads from « Réviser » opened first to the home page', async () => {
    const { app, router } = await mountApp()
    await router.push('/reviser')
    await flushPromises()
    expect(app.find('header a.review-link').attributes('href')).toBe('/')
  })

  it('draws the glow and the grid behind the top of the page, hidden from screen readers', async () => {
    const { app } = await mountApp()
    const backdrop = app.find('.site-backdrop')
    expect(backdrop.attributes('aria-hidden')).toBe('true')
    expect(backdrop.text()).toBe('')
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
    await scrollTo(380)
    expect(header.classes()).not.toContain('tucked')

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

  it('keeps the header shown when unfolding its second line shifts the page', async () => {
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
    // The second line unfolds: the header grows and the browser shifts the page down.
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

  it('frosts the header strongly enough to blur the text passing under it', () => {
    const header =
      /\.site-header\s*\{([^}]*)\}/.exec(readFileSync('src/App.vue', 'utf8'))?.[1] ?? ''
    expect(header).toMatch(
      /background:\s*color-mix\(in srgb, var\(--color-background\) 72%, transparent\)/,
    )
    expect(header).toMatch(/backdrop-filter:\s*blur\(16px\)/)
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

  function stubScreen(wide: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      media: query,
      matches: wide,
      addEventListener() {},
      removeEventListener() {},
    }))
  }

  it('keeps the whole header on one line, without a « Menu » button', async () => {
    const { app } = await mountApp()
    expect(app.findAll('header button').some((button) => button.text() === 'Menu')).toBe(false)
    const header = /\.site-header\s*\{([^}]*)\}/.exec(readFileSync('src/App.vue', 'utf8'))?.[1]
    expect(header).toMatch(/flex-wrap:\s*nowrap/)
  })

  it('gives the cube no coloured background when tapped or clicked', () => {
    const button =
      /\n\.menu-button\s*\{([^}]*)\}/.exec(readFileSync('src/App.vue', 'utf8'))?.[1] ?? ''
    expect(button).toMatch(/background:\s*none/)
    expect(button).toMatch(/-webkit-tap-highlight-color:\s*transparent/)
    // Only the lines of the cube turn green; the glow behind it keeps its colour.
    expect(readFileSync('src/App.vue', 'utf8')).not.toMatch(
      /\.menu-button\.toggled :deep\(\.site-logo\)/,
    )
  })

  it('turns the cube green after a first press, and back to its colours after a second one', async () => {
    stubScreen(true)
    const { app } = await mountApp()
    const button = app.find('header button.menu-button')
    expect(button.classes()).not.toContain('toggled')
    await button.trigger('click')
    expect(button.classes()).toContain('toggled')
    await button.trigger('click')
    expect(button.classes()).not.toContain('toggled')

    const style = readFileSync('src/App.vue', 'utf8')
    expect(style).toMatch(
      /\.menu-button\.toggled :deep\(\.from\),\s*\.menu-button\.toggled :deep\(\.to\)\s*\{\s*stop-color:\s*var\(--color-green\)/,
    )
    vi.unstubAllGlobals()
  })

  it('keeps the cube green on small screens while the menu is open, until a course closes it', async () => {
    stubScreen(false)
    const { app, router } = await mountApp()
    const button = app.find('header button.menu-button')
    await button.trigger('click')
    expect(button.classes()).toContain('toggled')
    await router.push('/cours/informatique/python/poo')
    await flushPromises()
    expect(button.classes()).not.toContain('toggled')
    vi.unstubAllGlobals()
  })

  it('opens and closes the catalog menu with the cube on small screens', async () => {
    stubScreen(false)
    const { app } = await mountApp()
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
    const { app, router } = await mountApp()
    await app.find('header button[aria-controls="catalogue"]').trigger('click')

    await router.push('/cours/informatique/python/poo')
    await flushPromises()
    expect(app.find('aside#catalogue').classes()).not.toContain('open')
    vi.unstubAllGlobals()
  })

  it('closes the drawer on small screens with a tap beside it or the Escape key', async () => {
    stubScreen(false)
    const { app } = await mountApp()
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
    const { app, router } = await mountApp()
    const root = document.documentElement
    expect(root.classList.contains('menu-locked')).toBe(false)
    await app.find('header button.menu-button').trigger('click')
    expect(root.classList.contains('menu-locked')).toBe(true)
    await router.push('/cours/informatique/python/poo')
    await flushPromises()
    expect(root.classList.contains('menu-locked')).toBe(false)
    expect(readFileSync('src/app/styles/base.css', 'utf8')).toMatch(
      /html\.menu-locked\s*\{[^}]*overflow:\s*hidden/,
    )
    vi.unstubAllGlobals()
  })

  it('never locks the page on wide screens, where the side bar sits beside it', async () => {
    stubScreen(true)
    await mountApp()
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

  it('hides and shows the side bar with the cube on wide screens, and leaves it as chosen', async () => {
    stubScreen(true)
    const { app, router } = await mountApp()
    const button = app.find('header button[aria-controls="catalogue"]')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(app.find('aside#catalogue').classes()).toContain('open')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(app.find('.site-body').classes()).toContain('without-sidebar')

    await button.trigger('click')
    await router.push('/cours/informatique/python/poo')
    await flushPromises()
    expect(app.find('aside#catalogue').classes()).toContain('open')
    expect(app.find('.site-body').classes()).not.toContain('without-sidebar')
    vi.unstubAllGlobals()
  })
})
