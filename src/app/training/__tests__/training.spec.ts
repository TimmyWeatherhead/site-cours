/** Use cases E1 to E6 of the training session, from the page to what the browser keeps. */
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, type Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import type { ContentRepository } from '../../../catalog/application/ports/contentRepository.ts'
import { contentRepositoryKey } from '../../../catalog/ui/contentRepository.ts'
import { useVisitorGrade } from '../../../catalog/ui/visitorGrade.ts'
import type { ExerciseIndexDocument } from '../../../exercises/application/exerciseIndex.ts'
import type { ExerciseMarks } from '../../../exercises/domain/exerciseMarks.ts'
import { browserTrainingStore } from '../../../exercises/infrastructure/browserTrainingStore.ts'
import ReviewPage from '../../review/ReviewPage.vue'
import { useDueCount } from '../exerciseMarks.ts'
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

async function open(component: Component) {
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

  it('E2: keeps what the visitor writes beside the solution, then forgets it', async () => {
    newStore().saveSession({
      exerciseIds: ['maths/c/derivees#ex-1', 'maths/c/derivees#ex-2'],
      outcomes: [],
    })
    const before = await open(TrainingPage)
    await before.page.find('textarea').setValue('x = 3\ncar 2x = 6')
    before.page.unmount()
    const { page, press } = await open(TrainingPage)
    expect(page.find('textarea').element.value).toBe('x = 3\ncar 2x = 6')
    await press('Voir la solution')
    expect(page.find('textarea').exists()).toBe(false)
    expect(page.find('.written').element.textContent).toBe('x = 3\ncar 2x = 6')
    expect(page.text()).toContain('Réponse 1')
    await press('Réussi')
    expect(page.find('textarea').element.value).toBe('')
    expect(newStore().loadSession()?.draft).toBeUndefined()
    await press('Voir la solution')
    expect(page.text()).not.toContain('Ma réponse')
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
    // Marked today: nothing is due before tomorrow, whatever the day the tests run.
    const again = { mark: 'again', markedAt: new Date().toISOString() } as const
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

  describe('reminders', () => {
    const id = (number: number) => `maths/c/derivees#ex-${number}`
    const again = (markedAt: string) => ({ mark: 'again', markedAt }) as const
    const card = '[aria-labelledby="review-exercises"]'
    const HeaderCount = defineComponent({
      setup: () => ({ ...useDueCount() }),
      template: '<b>{{ dueCount }}</b>',
    })

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T12:00:00') })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('R1: tells how many to do today, or the day of the next one', async () => {
      newStore().saveMarks({
        [id(1)]: again('2026-12-26T09:00:00.000Z'),
        'maths/c/derivees#retire': again('2026-12-01T09:00:00.000Z'),
      })
      const today = await open(ReviewPage)
      expect(today.page.find(card).text()).toContain(
        "Rien à refaire aujourd'hui. Prochain rappel : demain.",
      )
      expect(today.page.find(card).text()).not.toContain('Faire mes rappels')
      vi.setSystemTime(new Date('2026-12-27T08:00:00'))
      const tomorrow = await open(ReviewPage)
      expect(tomorrow.page.find(card).text()).toContain("À refaire aujourd'hui : 1")
    })

    it('R2: counts them for the header, without those taken out of the courses', async () => {
      const none = await open(HeaderCount)
      expect(none.page.text()).toBe('0')
      expect(loadExerciseIndex).not.toHaveBeenCalled()
      newStore().saveMarks({
        [id(1)]: again('2026-12-20T09:00:00.000Z'),
        [id(2)]: again('2026-12-26T09:00:00.000Z'),
        'maths/c/derivees#retire': again('2026-12-01T09:00:00.000Z'),
      })
      const { page } = await open(HeaderCount)
      expect(page.text()).toBe('1')
      vi.setSystemTime(new Date('2026-12-27T08:00:00'))
      document.dispatchEvent(new Event('visibilitychange'))
      await flushPromises()
      expect(page.text()).toBe('2')
    })

    it('R2: counts them all when the list of the exercises cannot be read', async () => {
      loadExerciseIndex.mockRejectedValue(new Error('offline'))
      newStore().saveMarks({ [id(1)]: again('2026-12-20T09:00:00.000Z') })
      expect((await open(HeaderCount)).page.text()).toBe('1')
    })

    it('R3, R5: does the five most overdue, says when they come back, then goes on', async () => {
      newStore().saveMarks(
        Object.fromEntries(
          NUMBERS.map((number) => [id(number), again(`2026-12-0${7 - number}T09:00:00.000Z`)]),
        ),
      )
      const review = await open(ReviewPage)
      await review.press('Faire mes rappels')
      expect(newStore().loadSession()?.exerciseIds).toEqual([6, 5, 4, 3, 2].map(id))
      const { page, press } = await open(TrainingPage)
      for (const mark of ['Réussi', 'À revoir', 'Réussi', 'Réussi', 'Réussi']) {
        await press('Voir la solution')
        await press(mark)
      }
      expect(page.text()).toContain('4 sur 5')
      expect(page.text()).toContain('Revient le 29 décembre')
      expect(page.text()).toContain('Revient demain')
      await press('Faire les rappels restants (1)')
      expect(page.text()).toContain('Exercice 1 sur 1')
      expect(page.text()).toContain('Énoncé 1')
      await press('Passer')
      expect(newStore().loadMarks()[id(1)]).toEqual(again('2026-12-06T09:00:00.000Z'))
    })

    it('R6: stops reminding of an exercise', async () => {
      newStore().saveMarks({
        [id(1)]: again('2026-12-20T09:00:00.000Z'),
        [id(2)]: {
          ...again('2026-12-20T09:00:00.000Z'),
          mark: 'passed',
          reminder: { passes: 1, dueOn: '2026-12-28' },
        },
      })
      const { page, press } = await open(ReviewPage)
      expect(page.find(card).text()).toContain('Réussis, en rappel (1)')
      expect(page.find(card).text()).toContain('Revient le 28 décembre')
      await press('Ne plus me le rappeler : Nom 1')
      expect(Object.keys(newStore().loadMarks())).toEqual([id(2)])
      expect(page.find(card).text()).not.toContain('Nom 1')
      await press('Ne plus me le rappeler : Nom 2')
      expect(page.find(card).text()).toContain("t'attendront ici")
    })
  })
})
