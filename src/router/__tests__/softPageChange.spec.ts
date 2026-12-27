import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { pageIsReady, softenArrival, softenPageChanges } from '../softPageChange.ts'

const page = { template: '<p />' }
function open() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/matiere', component: page },
    ],
  })
  const ready = { value: true }
  const fades: Promise<void>[] = []
  const startViewTransition = vi.fn<
    (change: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void> }
  >((change) => {
    const updated = Promise.resolve().then(change)
    fades.push(updated)
    return { ready: Promise.resolve(), finished: updated }
  })
  return { router, ready, fades, startViewTransition }
}

describe('softPageChange', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('fade from one page to the next, once the next one has its text', async () => {
    const { router, ready, fades, startViewTransition } = open()
    softenPageChanges(router, { startViewTransition }, () => ready.value)
    await router.push('/')
    expect(startViewTransition).not.toHaveBeenCalled()
    ready.value = false
    await router.push('/matiere')
    expect(router.currentRoute.value.path).toBe('/matiere')
    let faded = false
    void fades[0]?.then(() => (faded = true))
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(faded).toBe(false)
    ready.value = true
    await fades[0]
    expect(startViewTransition).toHaveBeenCalledOnce()
  })

  it('leave a choice kept in the address of the same page without a fade', async () => {
    const { router, startViewTransition } = open()
    softenPageChanges(router, { startViewTransition }, () => true)
    await router.push('/matiere')
    await router.push('/matiere?classe=seconde')
    expect(startViewTransition).not.toHaveBeenCalled()
  })

  it('change the page as before in a browser without fades', async () => {
    const { router } = open()
    softenPageChanges(router, {}, () => true)
    await router.push('/')
    await router.push('/matiere')
    expect(router.currentRoute.value.path).toBe('/matiere')
  })

  it('go on without the text of a page that takes too long', async () => {
    const { router, fades, startViewTransition } = open()
    softenPageChanges(router, { startViewTransition }, () => false, 60)
    await router.push('/')
    await router.push('/matiere')
    await expect(fades[0]).resolves.toBeUndefined()
  })

  it('keep the page left on Timmy’s home page in sight until this one has its text', async () => {
    const view = new EventTarget()
    const fade = { pause: vi.fn<() => void>(), play: vi.fn<() => void>() }
    let ready = false
    softenArrival(
      view,
      () => [fade],
      () => ready,
    )
    view.dispatchEvent(new Event('pagereveal'))
    expect(fade.pause).not.toHaveBeenCalled()
    view.dispatchEvent(
      Object.assign(new Event('pagereveal'), { viewTransition: { ready: Promise.resolve() } }),
    )
    await vi.waitFor(() => expect(fade.pause).toHaveBeenCalledOnce())
    expect(fade.play).not.toHaveBeenCalled()
    ready = true
    await vi.waitFor(() => expect(fade.play).toHaveBeenCalledOnce())
  })

  it('see a page as ready once it shows something else than its loading line', () => {
    expect(pageIsReady(document)).toBe(false)
    document.body.innerHTML = '<div id="contenu"><footer></footer></div>'
    expect(pageIsReady(document)).toBe(false)
    document.body.innerHTML = '<div id="contenu"><main><p class="loading"></p></main></div>'
    expect(pageIsReady(document)).toBe(false)
    document.body.innerHTML = '<div id="contenu"><main><h1>Cours</h1></main></div>'
    expect(pageIsReady(document)).toBe(true)
  })
})
