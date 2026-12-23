import { flushPromises, mount } from '@vue/test-utils'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import { smallProjectMap } from '../../application/__tests__/smallProjectMap.ts'
import type { ProjectProgress } from '../../domain/projectProgress.ts'
import { projectMapSourceKey, projectProgressStoreKey } from '../projectMapDependencies.ts'
import ProjectMapPage from '../ProjectMapPage.vue'

const COURSE = 'conception/besoin/bete-a-cornes'
const catalog = {
  subjects: [{ chapters: [{ courses: [{ id: COURSE, title: 'La bête à cornes' }] }] }],
}

async function mountPage(
  address = '/projet-industriel',
  load = () => Promise.resolve(smallProjectMap),
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/projet-industriel', component: ProjectMapPage },
      { path: '/', name: 'home', component: { template: '<p />' } },
      { path: '/:other(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push(address)
  let saved: ProjectProgress = {}
  const page = mount(ProjectMapPage, {
    attachTo: document.body,
    global: {
      plugins: [router],
      provide: {
        [projectMapSourceKey as symbol]: { loadProjectMap: load },
        [projectProgressStoreKey as symbol]: {
          load: () => saved,
          save: (progress: ProjectProgress) => (saved = progress),
        },
        [contentRepositoryKey as symbol]: { loadCatalog: () => Promise.resolve(catalog) },
      },
    },
  })
  await flushPromises()
  return { page, router, saved: () => saved }
}

const titles = (page: Awaited<ReturnType<typeof mountPage>>['page']) =>
  page.findAll('.document .document-title').map((title) => title.text())

describe('ProjectMapPage', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    // jsdom has no modal dialog: opening it is all the page needs here.
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
  })
  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('opens the first phase and folds the others', async () => {
    const { page } = await mountPage()
    const phases = page.findAll('.phase h2 button')
    expect(phases.map((phase) => phase.attributes('aria-expanded'))).toEqual(['true', 'false'])
    await phases[1]?.trigger('click')
    expect(phases[1]?.attributes('aria-expanded')).toBe('true')
  })

  it('writes the kind of project in the address and shows its documents', async () => {
    const { page, router } = await mountPage()
    await page.get('.type-field select').setValue('scrap')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ type: 'scrap' })
    expect(page.text()).toContain('Attends les bordereaux.')
    expect(titles(page).join()).toContain('Preuves d’élimination')
  })

  it('ticks a document, keeps it, and asks before clearing', async () => {
    const { page, saved } = await mountPage()
    await page.get('.document input').setValue(true)
    expect(saved()).toEqual({ general: ['need-statement'] })
    expect(page.get('.done-line').text()).toContain('1 fait sur 2 documents')
    await page.get('.done-line .link').trigger('click')
    expect(saved()).toEqual({ general: ['need-statement'] })
    await page.get('.done-line .danger').trigger('click')
    expect(saved()).toEqual({})
  })

  it('finds a document in a folded phase, and says when nothing fits', async () => {
    const { page } = await mountPage()
    await page.get('input[type="search"]').setValue('essais')
    expect(titles(page)).toHaveLength(1)
    expect(page.get('.result-count').text()).toBe('1 document trouvé')
    await page.get('input[type="search"]').setValue('zzz')
    expect(page.text()).toContain('Aucun document ne correspond')
  })

  it('opens a document with its published courses only; « back » closes it', async () => {
    const { page, router } = await mountPage()
    await page.get('.document .open').trigger('click')
    await flushPromises()
    const sheet = page.get('dialog')
    expect(sheet.text()).toContain('Expression du besoin')
    expect(sheet.findAll('a').map((link) => link.attributes('href'))).toEqual([`/cours/${COURSE}`])
    router.back()
    await flushPromises()
    expect(page.find('dialog').exists()).toBe(false)
  })

  it('opens the document of a shared address, and closes it on the same page', async () => {
    const { page, router } = await mountPage(
      '/projet-industriel?type=scrap&document=disposal-proof',
    )
    expect(page.get('dialog h2').text()).toBe('Preuves d’élimination')
    await page.get('dialog .close').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ type: 'scrap' })
  })

  it('offers to try again when the map cannot be loaded', async () => {
    const load = vi
      .fn<() => Promise<typeof smallProjectMap>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(smallProjectMap)
    const { page } = await mountPage('/projet-industriel', load)
    expect(page.text()).toContain('Chargement impossible')
    await page.get('button').trigger('click')
    await flushPromises()
    expect(titles(page)).toHaveLength(2)
  })

  it('has no accessibility fault, sheet open or closed', async () => {
    const { page } = await mountPage()
    const faults = async () =>
      (
        await axe.run(page.element, { rules: { 'color-contrast': { enabled: false } } })
      ).violations.map((violation) => violation.id)
    expect(await faults()).toEqual([])
    await page.get('.document .open').trigger('click')
    await flushPromises()
    expect(await faults()).toEqual([])
  })
})
