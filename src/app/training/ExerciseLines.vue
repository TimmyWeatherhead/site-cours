<script setup lang="ts">
/** Exercises by name, each leading to its place in its course. */
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'

defineProps<{ exercises: readonly PublishedExercise[] }>()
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
</style>
