import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { PromptsDocument } from '../../application/promptsDocument.ts'
import PromptsPage from '../PromptsPage.vue'
import { promptsSourceKey } from '../promptsSource.ts'

const library: PromptsDocument = {
  schemaVersion: 1,
  groups: [
    {
      id: 'recreer-le-site',
      name: 'Recréer le site',
      description: 'Le prompt qui recrée ce site.',
      prompts: [
        {
          id: 'creer-le-site',
          title: 'Créer le site',
          summary: 'Un prompt complet.',
          source: 'informatique/prompt/site.md',
          courseId: 'informatique/prompt/site',
          text: '# Mission\n\nConstruis le site.\n',
          lines: 3,
        },
      ],
    },
    {
      id: 'agents-ia',
      name: 'Agents IA',
      description: 'Les agents de Claude Code.',
      prompts: [
        {
          id: 'agent-prof',
          title: 'Agent prof',
          summary: 'Réécrit chaque cours.',
          source: '.claude/agents/prof.md',
          courseId: null,
          text: '---\nname: prof\n---\n# Agent prof\n',
          lines: 4,
        },
      ],
    },
  ],
}

async function mountPage(load: () => Promise<PromptsDocument>) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/prompts', name: 'prompts', component: PromptsPage },
      { path: '/cours/:id(.*)', name: 'course', component: { template: '<p />' } },
      { path: '/', name: 'home', component: { template: '<p />' } },
      { path: '/:other(.*)', component: { template: '<p />' } },
    ],
  })
  await router.push('/prompts')
  const page = mount(PromptsPage, {
    global: { plugins: [router], provide: { [promptsSourceKey as symbol]: { loadPrompts: load } } },
  })
  await flushPromises()
  return page
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('PromptsPage', () => {
  it('shows each group with its description and the count of its prompts, and a link to each group', async () => {
    const page = await mountPage(async () => library)
    expect(page.find('h1').text()).toBe('Prompts')
    expect(page.findAll('h2').map((heading) => heading.text())).toEqual([
      'Recréer le site (1)',
      'Agents IA (1)',
    ])
    expect(page.text()).toContain('Les agents de Claude Code.')
    expect(page.findAll('.group-links a').map((link) => link.attributes('href'))).toEqual([
      '#recreer-le-site',
      '#agents-ia',
    ])
  })

  it('shows each prompt with its summary, its file in the course repository and its size', async () => {
    const page = await mountPage(async () => library)
    const card = page.find('#agent-prof')
    expect(card.find('h3').text()).toBe('Agent prof')
    expect(card.text()).toContain('Réécrit chaque cours.')
    expect(card.text()).toContain('.claude/agents/prof.md')
    expect(card.text()).toContain('4 lignes')
    expect(card.find('a.source').attributes('href')).toBe(
      'https://github.com/TimmyWeatherhead/Cours/blob/HEAD/.claude/agents/prof.md',
    )
  })

  it('links a prompt that is also a course to its course page, and only then', async () => {
    const page = await mountPage(async () => library)
    expect(page.find('#creer-le-site a.course').attributes('href')).toBe(
      '/cours/informatique/prompt/site',
    )
    expect(page.find('#agent-prof a.course').exists()).toBe(false)
  })

  it('shows the whole text on demand, and hides it again', async () => {
    const page = await mountPage(async () => library)
    const card = page.find('#agent-prof')
    const read = card.find('button.read')
    expect(card.find('pre').exists()).toBe(false)
    expect(read.attributes('aria-expanded')).toBe('false')
    await read.trigger('click')
    expect(card.find('pre').text()).toBe('---\nname: prof\n---\n# Agent prof')
    expect(read.attributes('aria-expanded')).toBe('true')
    expect(read.text()).toBe('Masquer')
    await read.trigger('click')
    expect(card.find('pre').exists()).toBe(false)
  })

  it('copies the whole text of the prompt, then says « Copié » for a moment', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const page = await mountPage(async () => library)
    const copy = page.find('#creer-le-site button.copy')
    expect(copy.text()).toBe('Copier')
    await copy.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('# Mission\n\nConstruis le site.\n')
    expect(copy.text()).toBe('Copié')
    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(copy.text()).toBe('Copier')
  })

  it('says when the copy fails', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: async () => Promise.reject(new Error('refusé')) },
    })
    const page = await mountPage(async () => library)
    await page.find('#agent-prof button.copy').trigger('click')
    await flushPromises()
    expect(page.find('#agent-prof button.copy').text()).toBe('Échec de la copie')
  })

  it('offers to try again when the library cannot be loaded', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    let calls = 0
    const page = await mountPage(async () => {
      calls += 1
      if (calls === 1) throw new Error('réseau')
      return library
    })
    expect(page.text()).toContain('Chargement impossible')
    await page.find('button.retry').trigger('click')
    await flushPromises()
    expect(page.findAll('h2')).toHaveLength(2)
  })
})
