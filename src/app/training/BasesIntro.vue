<script setup lang="ts">
/** Before the test « Ai-je les bases ? » (use case B1): how many exercises, and from which courses. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'

const props = defineProps<{
  courseId: string
  exercises: readonly PublishedExercise[]
  /** A session is under way: the test takes its place. */
  replaces: boolean
}>()
defineEmits<{ start: [] }>()

const courses = computed(() => [
  ...new Map(props.exercises.map(({ courseId, courseTitle }) => [courseId, courseTitle])),
])
</script>

<template>
  <section aria-label="Avant de commencer">
    <template v-if="exercises.length > 0">
      <p role="status">
        {{ exercises.length }} {{ exercises.length > 1 ? 'exercices' : 'exercice' }}, pris dans
        {{ courses.length > 1 ? 'les cours' : 'le cours' }} à lire avant :
      </p>
      <ul>
        <li v-for="[id, title] in courses" :key="id">{{ title }}</li>
      </ul>
      <p>
        Cherche sur une feuille ou dans la page, compare avec la solution, puis note-toi : le bilan
        te dira quoi relire.
      </p>
      <p v-if="replaces" class="training-meta">
        Ta séance en cours sera remplacée. Les notes déjà données sont gardées.
      </p>
    </template>
    <p v-else role="status">Il n'y a pas d'exercice pour vérifier les bases de ce cours.</p>
    <p class="training-actions">
      <button
        v-if="exercises.length > 0"
        type="button"
        class="training-button main"
        @click="$emit('start')"
      >
        Commencer
      </button>
      <RouterLink :to="`${COURSE_ROUTE}/${courseId}`" class="training-button"
        >Revenir au cours</RouterLink
      >
    </p>
  </section>
</template>

<style scoped src="./training.css"></style>
