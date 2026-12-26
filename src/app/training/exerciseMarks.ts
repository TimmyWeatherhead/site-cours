/**
 * The marks of the exercises, shared by the pages and the « Réviser » button
 * of the header: a mark given on one shows at once on the others.
 */
import { computed, onBeforeUnmount, onMounted, shallowRef, watch, type ShallowRef } from 'vue'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import type { TrainingStore } from '../../exercises/application/ports/trainingStore.ts'
import { publishedExercises } from '../../exercises/application/exerciseIndex.ts'
import {
  dueExercises,
  forgetExercise,
  markExercise,
  type ExerciseMarks,
  type Mark,
} from '../../exercises/domain/exerciseMarks.ts'
import { dayOf, type Day } from '../../exercises/domain/reminders.ts'
import { useExerciseIndexSource, useTrainingStore } from './trainingDependencies.ts'

interface SharedMarks {
  readonly marks: ShallowRef<ExerciseMarks>
  readonly today: ShallowRef<Day>
}
const shared = new WeakMap<TrainingStore, SharedMarks>()

export function useExerciseMarks() {
  const store = useTrainingStore()
  const state = shared.get(store) ?? {
    marks: shallowRef(store.loadMarks()),
    today: shallowRef(dayOf(new Date())),
  }
  shared.set(store, state)

  /** Read again before each change: another tab may have given marks. */
  function change(next: (marks: ExerciseMarks) => ExerciseMarks) {
    store.saveMarks(next(store.loadMarks()))
    refresh()
  }
  function refresh() {
    state.marks.value = store.loadMarks()
    state.today.value = dayOf(new Date())
  }
  return {
    marks: state.marks,
    today: state.today,
    refresh,
    mark: (exerciseId: string, mark: Mark) =>
      change((marks) => markExercise(marks, exerciseId, mark, new Date())),
    stopReminding: (exerciseId: string) => change((marks) => forgetExercise(marks, exerciseId)),
    /** Forgets the marks and the session. */
    forget() {
      store.forget()
      refresh()
    },
  }
}

/**
 * Number of exercises to do today, for the header (use case R2). The list of
 * the exercises is read only when one waits, to leave out those the courses no
 * longer hold; without the network, all are counted.
 */
export function useDueCount() {
  const { marks, today, refresh } = useExerciseMarks()
  const repository = useContentRepository()
  const source = useExerciseIndexSource()
  const due = computed(() => dueExercises(marks.value, today.value))
  const published = shallowRef<ReadonlySet<string> | 'loading' | 'unknown'>('loading')

  const stop = watch(
    () => due.value.length > 0,
    async (waiting) => {
      if (!waiting || !source) return
      try {
        const [catalog, index] = await Promise.all([
          repository.loadCatalog(),
          source.loadExerciseIndex(),
        ])
        published.value = new Set(publishedExercises(catalog, index).map(({ id }) => id))
      } catch {
        published.value = 'unknown'
      }
    },
    { immediate: true },
  )

  /** A page left open until the next day, or marks given in another tab. */
  function refreshWhenSeen() {
    if (document.visibilityState === 'visible') refresh()
  }
  onMounted(() => document.addEventListener('visibilitychange', refreshWhenSeen))
  onBeforeUnmount(() => {
    stop()
    document.removeEventListener('visibilitychange', refreshWhenSeen)
  })

  const dueCount = computed(() => {
    const known = published.value
    if (known === 'loading') return 0
    return known === 'unknown' ? due.value.length : due.value.filter((id) => known.has(id)).length
  })
  return { dueCount, refresh }
}
