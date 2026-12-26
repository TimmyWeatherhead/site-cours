<script setup lang="ts">
/**
 * Exercises by name, each leading to its place in its course, with when it
 * comes back and, if asked, a way to stop its reminders (use case R6).
 */
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'

defineProps<{
  exercises: readonly PublishedExercise[]
  /** When each exercise comes back, in words, by its id. */
  notes?: ReadonlyMap<string, string>
  stoppable?: boolean
}>()
defineEmits<{ stop: [exerciseId: string] }>()
</script>

<template>
  <ul class="exercise-lines">
    <li v-for="exercise in exercises" :key="exercise.id">
      <RouterLink :to="`${COURSE_ROUTE}/${exercise.id}`">
        {{ exercise.name }}
        <span class="course"
          ><span class="visually-hidden">, </span>{{ exercise.courseTitle }}</span
        >
      </RouterLink>
      <p v-if="notes?.has(exercise.id) || stoppable" class="when">
        <span v-if="notes?.has(exercise.id)">{{ notes.get(exercise.id) }}</span>
        <button v-if="stoppable" type="button" @click="$emit('stop', exercise.id)">
          Ne plus me le rappeler<span class="visually-hidden"> : {{ exercise.name }}</span>
        </button>
      </p>
    </li>
  </ul>
</template>

<style scoped>
.exercise-lines {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.exercise-lines a {
  display: block;
  color: var(--color-text);
  text-decoration: none;
}

.exercise-lines a:hover {
  color: var(--color-accent);
}

.course {
  display: block;
  color: var(--color-muted);
  font-size: 0.82rem;
}

.when {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.75rem;
  align-items: center;
  margin: 0;
  color: var(--color-yellow);
  font-size: 0.82rem;
}

.when button {
  min-height: 1.75rem;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-muted);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.when button:hover {
  color: var(--color-accent);
}
</style>
