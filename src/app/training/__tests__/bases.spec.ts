/** Use cases B1 to B6 of « Ai-je les bases ? », from the address given by a course to the result. */
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import type { ExerciseIndexDocument } from '../../../exercises/application/exerciseIndex.ts'
import { startSession } from '../../../exercises/domain/trainingSession.ts'
import { browserTrainingStore } from '../../../exercises/infrastructure/browserTrainingStore.ts'
import type { ReadingGuideDocument } from '../../../reading/application/readingGuide.ts'
import { readingGuideSourceKey } from '../../../reading/ui/readingGuideSource.ts'
import { exerciseIndexSourceKey, trainingStoreKey } from '../trainingDependencies.ts'
import TrainingPage from '../TrainingPage.vue'

const TITLES = {
  'm/c/limites': 'Les limites',
  'm/c/suites': 'Les suites',
  'm/c/exp': "L'exponentielle",
}
const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-26T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'm',
      name: 'Mathématiques',
      description: null,
      chapters: [
        {
          id: 'c',
          name: 'C',
          description: null,
          courses: Object.entries(TITLES).map(([id, title]) => ({
            id,
            title,
            summary: null,
            tags: [],
            level: null,
            series: null,
            contentPath: `courses/${id}.json`,
          })),
        },
      ],
    },
  ],
}
const NUMBERS = [1, 2, 3, 4]
const index: ExerciseIndexDocument = {
  schemaVersion: 1,
  courses: Object.keys(TITLES).map((id) => ({
    id,
    exercises: NUMBERS.map((n) => ({ anchor: `ex-${n}`, name: `Nom ${n}`, difficulty: 1 })),
  })),
}
const entry = (title: string, prerequisites: string[]) => ({
  title,
  gradeRank: 0,
  prerequisites,
  minutes: 1,
  words: 1,
})
const guide: ReadingGuideDocument = {
  schemaVersion: 1,
  grades: [],
  reading: { reflectionMargin: 0, defaultWordsPerMinute: 180, wordsPerMinute: {} },
  courses: {
    'm/c/exp': entry("L'exponentielle", ['m/c/limites', 'm/c/suites', 'm/c/exp']),
    'm/c/limites': entry('Les limites', []),
  },
  glossary: [],
}
const html = NUMBERS.map(
  (n) =>
    `<h3 id="ex-${n}">Exercice ${n} — Nom ${n}</h3><p>Énoncé ${n}</p>` +
    `<details class="solution"><summary>solution</summary><p>Réponse ${n}</p></details>`,
).join('')

const kept: Record<string, string> = {}
const storage = {
  getItem: (key: string) => kept[key] ?? null,
  setItem: (key: string, value: string) => void (kept[key] = value),
  removeItem: (key: string) => void delete kept[key],
}
const newStore = () =>
  browserTrainingStore(
    () => storage,
    () => storage,
  )

async function open(address: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)*', name: 'home', component: { template: '<p />' } }],
  })
  await router.push(address)
  const page = mount(TrainingPage, {
    global: {
      plugins: [router],
      provide: {
        [contentRepositoryKey as symbol]: {
          loadCatalog: async () => catalog,
          loadCourse: async () => ({ schemaVersion: 1, id: 'c', toc: [], html }),
        },
        [exerciseIndexSourceKey as symbol]: { loadExerciseIndex: async () => index },
        [readingGuideSourceKey as symbol]: { loadReadingGuide: async () => guide },
        [trainingStoreKey as symbol]: newStore(),
      },
    },
  })
  await flushPromises()
  const press = async (text: string) => {
    const button = page.findAll('button').find((candidate) => candidate.text().includes(text))
    if (!button) throw new Error(`No button « ${text} » in: ${page.text()}`)
    await button.trigger('click')
    await flushPromises()
  }
  const answer = async (...marks: string[]) => {
    for (const mark of marks) {
      if (mark !== 'Passer') await press('Voir la solution')
      await press(mark)
    }
  }
  return { page, press, answer, router }
}
const TEST = '/s-entrainer?bases=m/c/exp'

describe('« Ai-je les bases ? »', () => {
  beforeEach(() => {
    for (const key of Object.keys(kept)) delete kept[key]
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('B1: announces the exercises and the courses they come from', async () => {
    const { page, press } = await open(TEST)
    expect(page.find('h1').text()).toBe('Ai-je les bases ?')
    expect(page.find('[role="status"]').text()).toContain('3 exercices')
    expect(page.findAll('li').map((line) => line.text())).toEqual(['Les limites', 'Les suites'])
    await press('Commencer')
    expect(page.text()).toContain('Exercice 1 sur 3')
  })

  it('B1: has nothing to ask without a course to read before, and ignores an unknown course', async () => {
    const without = await open('/s-entrainer?bases=m/c/limites')
    expect(without.page.text()).toContain("Il n'y a pas d'exercice")
    const unknown = await open('/s-entrainer?bases=x/y/z')
    expect(unknown.page.find('h1').text()).toBe("S'entraîner")
    expect(unknown.page.find('form').exists()).toBe(true)
  })

  it('B2: stops at any time, back to the course', async () => {
    const { press, router } = await open(TEST)
    await press('Commencer')
    await press('Arrêter')
    expect(router.currentRoute.value.path).toBe('/cours/m/c/exp')
    expect(newStore().loadSession()).toBeUndefined()
  })

  it('B3: says the visitor is ready, and leads to the course', async () => {
    const { page, press, answer } = await open(TEST)
    await press('Commencer')
    await answer('Réussi', 'Réussi', 'Réussi')
    expect(page.find('h2').text()).toBe('Tu as les bases')
    expect(page.find('a.main').attributes('href')).toBe('/cours/m/c/exp')
  })

  it('B4 and B6: names only the course to read again, never blocks, and keeps the reminder', async () => {
    const { page, press, answer } = await open(TEST)
    await press('Commencer')
    await answer('Réussi', 'À revoir', 'Passer')
    expect(page.find('h2').text()).toBe('À relire avant ce cours')
    expect(page.findAll('.to-read a').map((link) => link.attributes('href'))).toEqual([
      '/cours/m/c/suites',
    ])
    expect(page.find('.unchecked').text()).toContain('(Les limites)')
    expect(page.text()).toContain('Lire le cours quand même')
    const [[id, mark] = []] = Object.entries(newStore().loadMarks()).filter(
      ([, given]) => given.mark === 'again',
    )
    expect(id).toContain('m/c/suites#')
    expect(mark?.reminder?.passes).toBe(0)
  })

  it('B5: finds the result again, then takes other exercises', async () => {
    const before = await open(TEST)
    await before.press('Commencer')
    await before.answer('À revoir', 'Réussi', 'Réussi')
    const done = newStore().loadSession()?.exerciseIds ?? []
    const { page, press } = await open(TEST)
    expect(page.find('h2').text()).toBe('À relire avant ce cours')
    await press('Refaire le test')
    const session = newStore().loadSession()
    expect(session?.basesFor).toBe('m/c/exp')
    expect(session?.exerciseIds).toHaveLength(3)
    expect(session?.exerciseIds.filter((id) => done.includes(id))).toEqual([])
  })

  it('leaves the result aside for a visitor who comes to train', async () => {
    const test = await open(TEST)
    await test.press('Commencer')
    await test.answer('Réussi')
    expect((await open('/s-entrainer')).page.text()).toContain('Exercice 2 sur 3')
    await test.answer('Réussi', 'Réussi')
    expect((await open('/s-entrainer')).page.find('form').exists()).toBe(true)
  })

  it('takes the place of a session under way, once started', async () => {
    newStore().saveSession(startSession(['m/c/exp#ex-1']))
    const { page, press } = await open(TEST)
    expect(page.text()).toContain('Ta séance en cours sera remplacée.')
    expect(newStore().loadSession()?.basesFor).toBeUndefined()
    await press('Commencer')
    expect(newStore().loadSession()?.basesFor).toBe('m/c/exp')
  })
})
