/** Use cases E1 to E6 of the training session, from the page to what the browser keeps. */
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import type { ContentRepository } from '../../../catalog/application/ports/contentRepository.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import { useVisitorGrade } from '../../../catalog/ui/visitorGrade.ts'
import type { ExerciseIndexDocument } from '../../../exercises/application/exerciseIndex.ts'
import type { ExerciseMarks } from '../../../exercises/domain/exerciseMarks.ts'
import { browserTrainingStore } from '../../../exercises/infrastructure/browserTrainingStore.ts'
import ReviewPage from '../../review/ReviewPage.vue'
import { exerciseIndexSourceKey, trainingStoreKey } from '../trainingDependencies.ts'
import TrainingPage from '../TrainingPage.vue'

const NUMBERS = [1, 2, 3, 4, 5, 6]
const course = (id: string, title: string, grade: string) => ({
  id,
  title,
  summary: null,
  tags: [],
  level: null,
  grade,
  series: null,
  contentPath: `courses/${id}.json`,
})
const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-26T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  grades: [
    { id: 'seconde', name: 'Seconde' },
    { id: 'terminale', name: 'Terminale' },
  ],
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      description: null,
      chapters: [
        {
          id: 'c',
          name: 'C',
          description: null,
          courses: [course('maths/c/derivees', 'Les dérivées', 'terminale')],
        },
      ],
    },
    {
      id: 'physique',
      name: 'Physique',
      description: null,
      chapters: [
        {
          id: 'c',
          name: 'C',
          description: null,
          courses: [course('physique/c/atomes', 'Les atomes', 'seconde')],
        },
      ],
    },
  ],
}
const index: ExerciseIndexDocument = {
  schemaVersion: 1,
  courses: [
    {
      id: 'maths/c/derivees',
      exercises: NUMBERS.map((n) => ({ anchor: `ex-${n}`, name: `Nom ${n}`, difficulty: 2 })),
    },
    {
      id: 'physique/c/atomes',
      exercises: [{ anchor: 'ex-1', name: 'Protons', difficulty: null }],
    },
  ],
}
const html = NUMBERS.map(
  (n) =>
    `<h3 id="ex-${n}">Exercice ${n} — Nom ${n}</h3><p><strong>Difficulté : 2/5</strong></p>` +
    `<p>Énoncé ${n}</p><details class="solution"><summary>solution</summary><p>Réponse ${n}</p></details>`,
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
const loadCourse = vi.fn<ContentRepository['loadCourse']>()
const loadExerciseIndex = vi.fn<() => Promise<ExerciseIndexDocument>>()

async function open(component: typeof TrainingPage | typeof ReviewPage) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)*', name: 'home', component: { template: '<p />' } }],
  })
  const page = mount(component, {
    global: {
      plugins: [router],
      provide: {
        [contentRepositoryKey as symbol]: { loadCatalog: async () => catalog, loadCourse },
        [exerciseIndexSourceKey as symbol]: { loadExerciseIndex },
        [trainingStoreKey as symbol]: newStore(),
      },
    },
  })
  await flushPromises()
  const press = async (text: string) => {
    const button = page.findAll('button').find((candidate) => candidate.text().includes(text))
    if (!button) throw new Error(`No button « ${text} » in: ${page.text()}`)
    await button.trigger(button.attributes('type') === 'submit' ? 'submit' : 'click')
    await flushPromises()
  }
  return { page, press, router }
}

describe("« S'entraîner »", () => {
  beforeEach(() => {
    for (const key of Object.keys(kept)) delete kept[key]
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    useVisitorGrade().choose(null)
    loadCourse.mockReset().mockResolvedValue({ schemaVersion: 1, id: 'c', toc: [], html })
    loadExerciseIndex.mockReset().mockResolvedValue(index)
  })

  it('E1: proposes the usual year, tells how many exercises match, then draws five', async () => {
    useVisitorGrade().choose('terminale')
    const { page, press } = await open(TrainingPage)
    expect(page.find<HTMLSelectElement>('[name="classe"]').element.value).toBe('terminale')
    expect(page.text()).toContain('6 exercices correspondent.')
    expect(page.findAll('[name="matiere"] option').map((option) => option.text())).toEqual([
      'Toutes',
      'Mathématiques',
    ])
    await press('Commencer')
    expect(page.text()).toContain('Exercice 1 sur 5')
    expect(useVisitorGrade().gradeId.value).toBe('terminale')
  })

  it('E1: takes them all under five, and widens the difficulty when there is none', async () => {
    const { page, press } = await open(TrainingPage)
    await page.find('[name="classe"]').setValue('seconde')
    expect(page.text()).toContain('1 exercice correspond.')
    await page.find('[name="difficulte"]').setValue(3)
    expect(page.text()).toContain('Aucun exercice ne correspond.')
    await press('Prendre toutes les difficultés')
    await press('Commencer')
    expect(page.text()).toContain('Exercice 1 sur 1')
  })

  it('E2: shows the statement alone, the solution once asked, then the next exercise', async () => {
    newStore().saveSession({
      exerciseIds: ['maths/c/derivees#ex-1', 'maths/c/derivees#ex-2'],
      outcomes: [],
    })
    const { page, press } = await open(TrainingPage)
    expect(page.text()).toContain('Difficulté : 2/5')
    expect(page.text()).toContain('Énoncé 1')
    expect(page.text()).not.toContain('Réponse 1')
    expect(page.text()).not.toContain('Réussi')
    await press('Voir la solution')
    expect(page.text()).toContain('Réponse 1')
    await press('Réussi')
    expect(page.text()).toContain('Exercice 2 sur 2')
    expect(page.text()).not.toContain('Réponse 2')
    expect(newStore().loadMarks()['maths/c/derivees#ex-1']?.mark).toBe('passed')
    await press('Passer')
    expect(Object.keys(newStore().loadMarks())).toHaveLength(1)
  })

  it('E3: leads to the exercise in its course, and goes on where it was', async () => {
    newStore().saveSession({
      exerciseIds: ['maths/c/derivees#ex-1', 'maths/c/derivees#ex-2'],
      outcomes: ['skipped'],
    })
    const { page } = await open(TrainingPage)
    expect(page.find('.exercise .training-meta a').attributes('href')).toBe(
      '/cours/maths/c/derivees#ex-2',
    )
    page.unmount()
    const back = await open(TrainingPage)
    expect(back.page.text()).toContain('Exercice 2 sur 2')
  })

  it('E4: sums up the session, then does again what is to do again', async () => {
    newStore().saveSession({
      exerciseIds: ['maths/c/derivees#ex-1', 'maths/c/derivees#ex-2'],
      outcomes: ['passed'],
    })
    const { page, press } = await open(TrainingPage)
    await press('Voir la solution')
    await press('À revoir')
    expect(page.text()).toContain('1 sur 2')
    expect(page.find('.exercise-lines').text()).toContain('Nom 2')
    expect(page.find('.exercise-lines').text()).toContain('Les dérivées')
    await press('Refaire ceux à revoir')
    expect(page.text()).toContain('Exercice 1 sur 1')
    expect(page.text()).toContain('Énoncé 2')
    await press('Passer')
    await press('Autre séance')
    expect(page.find('.training-choice').exists()).toBe(true)
  })

  it('E5: « Réviser » keeps those to do again, without one taken out of the courses', async () => {
    const again = { mark: 'again', markedAt: '2026-12-26T10:00:00.000Z' } as const
    const marks: ExerciseMarks = {
      'maths/c/derivees#ex-1': again,
      'maths/c/derivees#retire': again,
      'maths/c/derivees#ex-3': { ...again, mark: 'passed' },
    }
    newStore().saveMarks(marks)
    const { page, press, router } = await open(ReviewPage)
    const card = page.find('[aria-labelledby="review-exercises"]')
    expect(card.text()).toContain('À revoir : 1')
    expect(card.findAll('.exercise-lines li').map((line) => line.text())).toEqual([
      expect.stringContaining('Nom 1'),
    ])
    await press('Refaire ceux à revoir')
    expect(newStore().loadSession()?.exerciseIds).toEqual(['maths/c/derivees#ex-1'])
    expect(router.currentRoute.value.path).toBe('/s-entrainer')
    await press('Effacer ma progression')
    await press('Oui, effacer')
    expect(newStore().loadMarks()).toEqual({})
    expect(newStore().loadSession()).toBeUndefined()
    expect(page.find('[aria-labelledby="review-exercises"]').text()).not.toContain('Nom 1')
  })

  it('E6: says the network is needed, then goes on once it is back', async () => {
    loadExerciseIndex.mockRejectedValueOnce(new Error('offline'))
    const { page, press } = await open(TrainingPage)
    expect(page.find('[role="alert"]').text()).toContain('sans réseau')
    await press('Réessayer')
    loadCourse.mockRejectedValueOnce(new Error('offline'))
    await press('Commencer')
    expect(page.find('[role="alert"]').text()).toContain('il faut le réseau')
    await press('Réessayer')
    expect(page.text()).toContain('Voir la solution')
  })
})
