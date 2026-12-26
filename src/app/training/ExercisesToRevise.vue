<script setup lang="ts">
/**
 * « S'entraîner » on the « Réviser » page: opens a session, tells which
 * exercises to do today (use cases R1, R5 and R6) and keeps those marked
 * « À revoir » until they are marked « Réussi » (E1 and E5). An exercise the
 * courses no longer hold is left out.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { TRAINING_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import {
  publishedExercises,
  type PublishedExercise,
} from '../../exercises/application/exerciseIndex.ts'
import { exercisesToRevise, plannedReminders } from '../../exercises/domain/exerciseMarks.ts'
import {
  currentExercise,
  SESSION_SIZE,
  startSession,
} from '../../exercises/domain/trainingSession.ts'
import ExerciseLines from './ExerciseLines.vue'
import { useExerciseMarks } from './exerciseMarks.ts'
import { dayInWords } from './reminderText.ts'
import { useExerciseIndexSource, useTrainingStore } from './trainingDependencies.ts'

const props = defineProps<{ catalog: CatalogDocument }>()

/** Lines shown at once; the others are folded under them. */
const SHOWN = 5

const store = useTrainingStore()
const source = useExerciseIndexSource()
const router = useRouter()
const { marks, today, refresh, stopReminding } = useExerciseMarks()
refresh()

const underWay = computed(() => {
  // Read again when the marks change: « Effacer ma progression » closes the session too.
  void marks.value
  const session = store.loadSession()
  return session !== undefined && currentExercise(session) !== undefined
})

const byId = ref<ReadonlyMap<string, PublishedExercise>>(new Map())
watch(
  () => Object.keys(marks.value).length > 0,
  (marked) => {
    if (!marked) return
    source?.loadExerciseIndex().then(
      (index) =>
        (byId.value = new Map(
          publishedExercises(props.catalog, index).map((exercise) => [exercise.id, exercise]),
        )),
      // Without the list (no network), the card still opens the page.
      () => {},
    )
  },
  { immediate: true },
)

const planned = computed(() =>
  plannedReminders(marks.value).filter(({ exerciseId }) => byId.value.has(exerciseId)),
)
const due = computed(() => planned.value.filter(({ dueOn }) => dueOn <= today.value))
const notes = computed(
  () =>
    new Map(
      planned.value.map(({ exerciseId, dueOn }) => [
        exerciseId,
        dueOn <= today.value
          ? "À refaire aujourd'hui"
          : `Revient ${dayInWords(dueOn, today.value)}`,
      ]),
    ),
)

const exercisesOf = (ids: readonly string[]) => ids.flatMap((id) => byId.value.get(id) ?? [])
const toRevise = computed(() => exercisesOf(exercisesToRevise(marks.value)))
/** Some are not for today: « Faire mes rappels » would leave them out. */
const toReviseLater = computed(() =>
  toRevise.value.some(({ id }) => !due.value.some(({ exerciseId }) => exerciseId === id)),
)
/** Exercises passed since, that still come back. */
const reminded = computed(() =>
  exercisesOf(
    planned.value
      .map(({ exerciseId }) => exerciseId)
      .filter((id) => marks.value[id]?.mark === 'passed'),
  ),
)

function start(exerciseIds: readonly string[]) {
  store.saveSession(startSession(exerciseIds.slice(0, SESSION_SIZE)))
  void router.push(TRAINING_ROUTE)
}
</script>

<template>
  <section class="review-card" aria-labelledby="review-exercises">
    <h2 id="review-exercises" class="section-mark">Exercices</h2>
    <p v-if="toRevise.length + reminded.length === 0" class="note">
      Des exercices tirés des cours, un par un, avec leur solution. Ceux que tu notes « À revoir »
      t'attendront ici et reviendront au bon moment.
    </p>
    <template v-else>
      <p class="today" role="status">
        <template v-if="due.length > 0"
          >À refaire aujourd'hui : <strong>{{ due.length }}</strong></template
        >
        <template v-else-if="planned[0]"
          >Rien à refaire aujourd'hui. Prochain rappel :
          {{ dayInWords(planned[0].dueOn, today) }}.</template
        >
      </p>
    </template>
    <p class="training-actions">
      <button
        v-if="due.length > 0"
        type="button"
        class="training-button main"
        @click="start(due.map(({ exerciseId }) => exerciseId))"
      >
        Faire mes rappels
      </button>
      <RouterLink :to="TRAINING_ROUTE" :class="['training-button', { main: due.length === 0 }]">{{
        underWay ? 'Reprendre la séance' : "S'entraîner"
      }}</RouterLink>
      <button
        v-if="toReviseLater"
        type="button"
        class="training-button"
        @click="start(toRevise.map(({ id }) => id))"
      >
        Refaire ceux à revoir
      </button>
    </p>
    <template v-if="toRevise.length + reminded.length > 0">
      <template v-if="toRevise.length > 0">
        <p class="note">À revoir : {{ toRevise.length }}</p>
        <ExerciseLines
          :exercises="toRevise.slice(0, SHOWN)"
          :notes="notes"
          stoppable
          @stop="stopReminding"
        />
        <details v-if="toRevise.length > SHOWN">
          <summary>Voir les autres ({{ toRevise.length - SHOWN }})</summary>
          <ExerciseLines
            :exercises="toRevise.slice(SHOWN)"
            :notes="notes"
            stoppable
            @stop="stopReminding"
          />
        </details>
      </template>
      <details v-if="reminded.length > 0">
        <summary>Réussis, en rappel ({{ reminded.length }})</summary>
        <ExerciseLines :exercises="reminded" :notes="notes" stoppable @stop="stopReminding" />
      </details>
    </template>
  </section>
</template>

<style scoped src="./training.css"></style>
<style scoped>
/* The card follows the other cards of the « Réviser » page (ReviewPage.vue). */
.review-card {
  padding: 1rem 1.2rem;
  border: 1px solid var(--color-border);
  border-radius: 0.9rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.review-card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.note {
  margin: 0 0 0.6rem;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.today {
  margin: 0 0 0.6rem;
}

.training-actions {
  margin: 0.9rem 0;
}

details {
  margin-top: 0.6rem;
}

summary {
  margin-bottom: 0.6rem;
  color: var(--color-accent);
  cursor: pointer;
}
</style>
