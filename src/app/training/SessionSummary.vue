<script setup lang="ts">
/**
 * End of a session (use cases E4 and R3): what was passed, what is to do
 * again, and when each exercise comes back.
 */
import { computed } from 'vue'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'
import { reminderOf, type ExerciseMarks } from '../../exercises/domain/exerciseMarks.ts'
import type { Day } from '../../exercises/domain/reminders.ts'
import { exercisesWith, type TrainingSession } from '../../exercises/domain/trainingSession.ts'
import ExerciseLines from './ExerciseLines.vue'
import { comesBack } from './reminderText.ts'

const props = defineProps<{
  session: TrainingSession
  exercises: ReadonlyMap<string, PublishedExercise>
  marks: ExerciseMarks
  today: Day
  /** Exercises still to do today. */
  due: number
}>()
defineEmits<{ remind: []; again: [exerciseIds: readonly string[]]; another: [] }>()

const total = computed(() => props.session.exerciseIds.length)
const passed = computed(() => exercisesWith(props.session, 'passed').length)
const skipped = computed(() => exercisesWith(props.session, 'skipped').length)
const toRevise = computed(() =>
  exercisesWith(props.session, 'again').flatMap((id) => props.exercises.get(id) ?? []),
)

/** Exercises passed that come back later, or that are now learned. */
const reminded = computed(() =>
  exercisesWith(props.session, 'passed')
    .filter((id) => reminderOf(props.marks, id) !== undefined)
    .flatMap((id) => props.exercises.get(id) ?? []),
)
const notes = computed(
  () =>
    new Map(
      props.session.exerciseIds.flatMap((id) => {
        const reminder = reminderOf(props.marks, id)
        return reminder ? [[id, comesBack(reminder, props.today)] as const] : []
      }),
    ),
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
      <ExerciseLines :exercises="toRevise" :notes="notes" />
      <p class="training-meta">Ils t'attendent aussi sur la page Réviser.</p>
    </template>
    <template v-if="reminded.length > 0">
      <h3>Réussis, en rappel</h3>
      <ExerciseLines :exercises="reminded" :notes="notes" />
    </template>
    <p class="training-actions">
      <button v-if="due > 0" type="button" class="training-button main" @click="$emit('remind')">
        Faire les rappels restants ({{ due }})
      </button>
      <button
        v-if="toRevise.length > 0"
        type="button"
        :class="['training-button', { main: due === 0 }]"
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
        :class="['training-button', { main: toRevise.length === 0 && due === 0 }]"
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
