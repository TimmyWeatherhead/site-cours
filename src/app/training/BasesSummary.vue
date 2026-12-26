<script setup lang="ts">
/**
 * End of the test « Ai-je les bases ? » (use cases B3 to B5): ready to read the
 * course, or the courses to read again first. Reading is always offered.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'
import { basesResult } from '../../exercises/domain/basesTest.ts'
import { exercisesWith, type TrainingSession } from '../../exercises/domain/trainingSession.ts'

const props = defineProps<{
  session: TrainingSession
  courseId: string
  exercises: ReadonlyMap<string, PublishedExercise>
}>()
defineEmits<{ again: [] }>()

const TITLES = {
  ready: 'Tu as les bases',
  'read-again': 'À relire avant ce cours',
  unchecked: 'Bases pas encore vérifiées',
} as const

const result = computed(() => basesResult(props.session, (id) => props.exercises.get(id)?.courseId))
const passed = computed(() => exercisesWith(props.session, 'passed').length)
const named = (ids: readonly string[]) => ids.flatMap((id) => props.exercises.get(id) ?? [])
const coursesToRead = computed(() => {
  const missed = named(exercisesWith(props.session, 'again'))
  return result.value.coursesToRead.map((id) => {
    const ofCourse = missed.filter(({ courseId }) => courseId === id)
    return {
      id,
      title: ofCourse[0]?.courseTitle ?? id,
      missed: ofCourse.map(({ name }) => name).join(', '),
    }
  })
})
const unchecked = computed(() => named(result.value.unchecked))
</script>

<template>
  <section aria-labelledby="bases-title">
    <h2 id="bases-title" tabindex="-1">{{ TITLES[result.verdict] }}</h2>
    <p>
      {{ passed > 1 ? 'Exercices réussis' : 'Exercice réussi' }} :
      <strong>{{ passed }} sur {{ session.exerciseIds.length }}</strong
      >.
    </p>
    <template v-if="coursesToRead.length > 0">
      <ul class="to-read">
        <li v-for="course in coursesToRead" :key="course.id">
          <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.title }}</RouterLink>
          <span class="missed">À revoir : {{ course.missed }}</span>
        </li>
      </ul>
      <p class="training-meta">Les exercices à revoir t'attendent aussi sur la page Réviser.</p>
    </template>
    <p v-if="unchecked.length > 0" class="unchecked">
      Sans note, donc pas {{ unchecked.length > 1 ? 'vérifiés' : 'vérifié' }} :
      {{ unchecked.map(({ name, courseTitle }) => `${name} (${courseTitle})`).join(', ') }}.
    </p>
    <p class="training-actions">
      <RouterLink
        :to="`${COURSE_ROUTE}/${courseId}`"
        :class="['training-button', { main: result.verdict === 'ready' }]"
        >{{
          result.verdict === 'read-again' ? 'Lire le cours quand même' : 'Lire le cours'
        }}</RouterLink
      >
      <button
        type="button"
        :class="['training-button', { main: result.verdict !== 'ready' }]"
        @click="$emit('again')"
      >
        Refaire le test
      </button>
    </p>
  </section>
</template>

<style scoped src="./training.css"></style>
<style scoped>
h2:focus {
  outline: none;
}

.to-read {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.to-read a {
  display: block;
  font-weight: 600;
}

.missed {
  color: var(--color-yellow);
  font-size: 0.85rem;
}
</style>
