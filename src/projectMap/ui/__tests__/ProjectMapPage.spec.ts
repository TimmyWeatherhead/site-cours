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

type Page = Awaited<ReturnType<typeof mountPage>>['page']
const showLayout = async (page: Page, name: string) => {
  const button = page.findAll('.layouts button').find((item) => item.text() === name)
  await button?.trigger('click')
}
const showMap = (page: Page) => showLayout(page, 'Carte')
const showActors = (page: Page) => showLayout(page, 'Par métier')
const titles = (page: Page) =>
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
    vi.restoreAllMocks()
  })

  it('leads back to all the courses', async () => {
    const { page } = await mountPage()
    expect(page.find('a[href="/"]').text()).toBe('Tous les cours')
    page.unmount()
  })

  it('lists every actor, folded, with what they write and approve', async () => {
    const { page } = await mountPage()
    await showActors(page)
    const actors = page.findAll('.actor h3 button')
    expect(actors.map((actor) => actor.attributes('aria-expanded'))).toEqual(['false', 'false'])
    await actors[0]?.trigger('click')
    expect(actors[0]?.attributes('aria-expanded')).toBe('true')
    const client = page.get('.fold-item.actor')
    expect(client.findAll('.part').map((part) => part.text())).toEqual(['Écrit', 'Valide'])
    await page.get('.all').trigger('click')
    expect(actors[1]?.attributes('aria-expanded')).toBe('true')
  })

  it('opens on the first phase to do; a chevron shows the documents of another', async () => {
    const { page, router } = await mountPage()
    const steps = page.findAll('.steps button')
    expect(steps.map((step) => step.find('.step-name').text())).toEqual([
      'Besoin',
      'Mise en service',
    ])
    expect(steps.map((step) => step.attributes('aria-pressed'))).toEqual(['true', 'false'])
    expect(titles(page)).toEqual(['Expression du besoin'])
    expect(page.get('.document-note').text()).toBe('Écrit par : Client. Validé par : Client.')
    await steps[1]?.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ etape: 'commissioning' })
    expect(page.findAll('.phase h2').map((name) => name.text())).toEqual(['Mise en service'])
    expect(page.get('.document-title').text()).toContain('PV d’essais')
  })

  it('stays on the phase when its last document is ticked', async () => {
    const { page, saved } = await mountPage()
    await page.get('.document input').setValue(true)
    expect(saved()).toEqual({ general: ['need-statement'] })
    expect(page.get('.phase h2').text()).toBe('Besoin')
    expect(page.get('.phase-facts').text()).toBe('1 document, 1 fait')
  })

  it('writes the kind of project in the address and shows its documents', async () => {
    const { page, router } = await mountPage()
    await showActors(page)
    await page.get('.domain').trigger('click')
    await page.get('.types button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ type: 'scrap' })
    expect(page.text()).toContain('Attends les bordereaux.')
    expect(titles(page).join()).toContain('Preuves d’élimination')
  })

  it('ticks a document, keeps it, and asks before clearing', async () => {
    const { page, saved } = await mountPage()
    await showActors(page)
    await page.get('.document input').setValue(true)
    expect(saved()).toEqual({ general: ['need-statement'] })
    expect(page.get('.done-line').text()).toContain('1 fait sur 2 documents')
    await page.get('.done-line .link').trigger('click')
    expect(saved()).toEqual({ general: ['need-statement'] })
    await page.get('.done-line .danger').trigger('click')
    expect(saved()).toEqual({})
  })

  it('finds a document in any phase, and says when nothing fits', async () => {
    const { page } = await mountPage()
    await page.get('input[type="search"]').setValue('essais')
    expect(titles(page)).toHaveLength(1)
    expect(page.get('.result-count').text()).toBe('1 document trouvé')
    await page.get('input[type="search"]').setValue('zzz')
    expect(page.text()).toContain('Aucun document ne correspond')
  })

  it('opens a document with its published courses only; « back » closes it', async () => {
    const { page, router } = await mountPage()
    await showActors(page)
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

  it('draws the map: documents by actor and phase, bright only where the filters look', async () => {
    const { page, router } = await mountPage()
    await showMap(page)
    const documents = () => page.findAll('.swimlanes .document')
    expect(documents().map((item) => item.attributes('data-document'))).toEqual([
      'need-statement',
      'test-report',
    ])
    expect(page.findAll('.wire.thread')).toHaveLength(1)
    await page.get('input[type="search"]').setValue('essais')
    expect(documents().map((item) => item.classes('dim'))).toEqual([true, false])
    await page.get('input[type="search"]').setValue('')
    await page.get('.actor button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ acteur: 'client' })
  })

  it('puts the phases one above the other to unfold, where eight columns do not fit', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360)
    const { page } = await mountPage()
    await showMap(page)
    const phases = page.findAll('.stacked tbody')
    expect(phases.map((phase) => phase.get('.phase-name').text())).toEqual([
      'Besoin',
      'Mise en service',
    ])
    expect(phases[1]?.find('.lane-name').exists()).toBe(false)
    await phases[1]?.get('.phase').trigger('click')
    expect(phases[1]?.findAll('.lane-name').map((name) => name.text())).toEqual([
      'Client',
      'Chef de projet',
    ])
    expect(page.findAll('.wire.thread')).toHaveLength(1)
  })

  it('unfolds the phase of the open document on a small screen', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360)
    const { page } = await mountPage('/projet-industriel?document=test-report')
    await showMap(page)
    expect(page.find('.stacked [data-document="test-report"]').exists()).toBe(true)
  })

  it('shows the exchanges of a document on the map, and closes it on a second click', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { page } = await mountPage()
    await showMap(page)
    const report = page.get('[data-document="test-report"]')
    await report.trigger('click')
    await flushPromises()
    expect(page.get('dialog').classes()).toContain('docked')
    expect(page.findAll('.wire.input')).toHaveLength(1)
    expect(page.findAll('.badge').map((badge) => badge.text())).toEqual(['valide', 'rédige'])
    await report.trigger('click')
    await flushPromises()
    expect(page.find('dialog').exists()).toBe(false)
  })

  it('opens a gate with its question and its evidence', async () => {
    const { page, router } = await mountPage()
    await page.get('.phase .gate').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ jalon: 'need' })
    expect(page.get('dialog').text()).toContain('Le problème est réel ?')
    await page.get('dialog .document-links button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ document: 'need-statement' })
  })

  it('adds one thing to the project from the filters', async () => {
    const { page, router } = await mountPage()
    await page.findAll('.traits input')[1]?.setValue(true)
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ avec: 'run.scrapping' })
    expect(page.get('.done-line').text()).toContain('sur 3 documents')
  })

  it('copies the instruction for an AI', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { page } = await mountPage('/projet-industriel?document=need-statement')
    await page.get('dialog .copy').trigger('click')
    await flushPromises()
    expect(writeText.mock.calls[0]?.[0]).toContain('Document : Expression du besoin')
    expect(page.get('.copy-state').text()).toBe('Consigne copiée.')
  })

  it('ends by saying that it comes from courses and binds nobody', async () => {
    const { page } = await mountPage()
    const notice = page.get('.notice')
    expect(notice.text()).toContain('issue de mes cours')
    expect(notice.text()).toContain("n'est pas contractuelle")
    // In plain sight, under the folded parts.
    expect(notice.element.closest('details')).toBeNull()
    expect(notice.element.previousElementSibling?.matches('details.part')).toBe(true)
    expect(notice.element.nextElementSibling).toBeNull()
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
    expect(titles(page)).toHaveLength(1)
  })

  it('has no accessibility fault, sheet open or closed', async () => {
    const { page } = await mountPage()
    const faults = async () =>
      (
        await axe.run(page.element, { rules: { 'color-contrast': { enabled: false } } })
      ).violations.map((violation) => violation.id)
    expect(await faults()).toEqual([])
    await showMap(page)
    expect(await faults()).toEqual([])
    await showActors(page)
    expect(await faults()).toEqual([])
    await page.get('.document .open').trigger('click')
    await flushPromises()
    expect(await faults()).toEqual([])
  })
})
