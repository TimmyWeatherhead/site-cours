<script setup lang="ts">
/**
 * « S'entraîner » on the « Réviser » page: opens a session, and keeps the
 * exercises marked « À revoir » until they are marked « Réussi » (use cases
 * E1 and E5). An exercise the courses no longer hold is left out.
 */
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { TRAINING_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import {
  publishedExercises,
  type PublishedExercise,
} from '../../exercises/application/exerciseIndex.ts'
import { exercisesToRevise } from '../../exercises/domain/exerciseMarks.ts'
import {
  currentExercise,
  SESSION_SIZE,
  startSession,
} from '../../exercises/domain/trainingSession.ts'
import ExerciseLines from './ExerciseLines.vue'
import { useExerciseIndexSource, useTrainingStore } from './trainingDependencies.ts'

const props = defineProps<{ catalog: CatalogDocument }>()

/** Lines shown at once; the others are folded under them. */
const SHOWN = 5

const store = useTrainingStore()
const router = useRouter()
const session = store.loadSession()
const underWay = session !== undefined && currentExercise(session) !== undefined
const toRevise = exercisesToRevise(store.loadMarks())

const published = ref<readonly PublishedExercise[]>([])
if (toRevise.length > 0) {
  useExerciseIndexSource()
    ?.loadExerciseIndex()
    .then(
      (index) => (published.value = publishedExercises(props.catalog, index)),
      // Without the list (no network), the card still opens the page.
      () => {},
    )
}
const lines = computed(() => {
  const byId = new Map(published.value.map((exercise) => [exercise.id, exercise]))
  return toRevise.flatMap((id) => byId.get(id) ?? [])
})

/** A session of the oldest exercises to do again. */
function doAgain() {
  store.saveSession(startSession(lines.value.slice(0, SESSION_SIZE).map(({ id }) => id)))
  void router.push(TRAINING_ROUTE)
}
</script>

<template>
  <section class="review-card" aria-labelledby="review-exercises">
    <h2 id="review-exercises" class="section-mark">Exercices</h2>
    <p v-if="lines.length === 0" class="note">
      Des exercices tirés des cours, un par un, avec leur solution. Ceux que tu notes « À revoir »
      t'attendront ici.
    </p>
    <template v-else>
      <p class="note">À revoir : {{ lines.length }}</p>
      <ExerciseLines :exercises="lines.slice(0, SHOWN)" />
      <details v-if="lines.length > SHOWN">
        <summary>Voir les autres ({{ lines.length - SHOWN }})</summary>
        <ExerciseLines :exercises="lines.slice(SHOWN)" />
      </details>
    </template>
    <p class="training-actions">
      <RouterLink :to="TRAINING_ROUTE" class="training-button main">{{
        underWay ? 'Reprendre la séance' : "S'entraîner"
      }}</RouterLink>
      <button v-if="lines.length > 0" type="button" class="training-button" @click="doAgain">
        Refaire ceux à revoir
      </button>
    </p>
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

.training-actions {
  margin: 0.9rem 0 0;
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
