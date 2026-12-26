<script setup lang="ts">
/** End of a session (use case E4): what was passed, what is to do again. */
import { computed } from 'vue'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'
import { exercisesWith, type TrainingSession } from '../../exercises/domain/trainingSession.ts'
import ExerciseLines from './ExerciseLines.vue'

const props = defineProps<{
  session: TrainingSession
  exercises: ReadonlyMap<string, PublishedExercise>
}>()
defineEmits<{ again: [exerciseIds: readonly string[]]; another: [] }>()

const total = computed(() => props.session.exerciseIds.length)
const passed = computed(() => exercisesWith(props.session, 'passed').length)
const skipped = computed(() => exercisesWith(props.session, 'skipped').length)
const toRevise = computed(() =>
  exercisesWith(props.session, 'again').flatMap((id) => props.exercises.get(id) ?? []),
)
</script>

<template>
  <section aria-labelledby="summary-title">
    <h2 id="summary-title" tabindex="-1">Bilan de la séance</h2>
    <p>
      {{ passed > 1 ? 'Exercices réussis' : 'Exercice réussi' }} :
      <strong>{{ passed }} sur {{ total }}</strong
      ><template v-if="skipped > 0"> (sans note : {{ skipped }})</template>.
    </p>
    <template v-if="toRevise.length > 0">
      <h3>À revoir</h3>
      <ExerciseLines :exercises="toRevise" />
      <p class="training-meta">Ils t'attendent aussi sur la page Réviser.</p>
    </template>
    <p class="training-actions">
      <button
        v-if="toRevise.length > 0"
        type="button"
        class="training-button main"
        @click="
          $emit(
            'again',
            toRevise.map(({ id }) => id),
          )
        "
      >
        Refaire ceux à revoir
      </button>
      <button
        type="button"
        :class="['training-button', { main: toRevise.length === 0 }]"
        @click="$emit('another')"
      >
        Autre séance
      </button>
    </p>
  </section>
</template>

<style scoped src="./training.css"></style>
<style scoped>
h2:focus {
  outline: none;
}
</style>
