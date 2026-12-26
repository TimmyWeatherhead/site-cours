<script setup lang="ts">
/**
 * « Ma classe », at the top of the list of the courses: every school year with
 * its number of courses, and « Toutes les classes ». Each year is a link to its
 * own address, so its list can be shared; a click also keeps the year for the
 * next visit, which opening a shared link does not do.
 */
import { RouterLink } from 'vue-router'
import { gradeAddress } from '../application/contentPaths.ts'
import type { GradeChoice } from '../application/gradeCourses.ts'
import { useVisitorGrade } from './visitorGrade.ts'

defineProps<{
  choices: readonly GradeChoice[]
  /** Year whose courses are shown; none for every year. */
  current?: string
  /** Number of courses of every year together. */
  total: number
}>()

const { choose } = useVisitorGrade()
</script>

<template>
  <nav class="grade-picker" aria-label="Choisir sa classe">
    <RouterLink
      to="/"
      class="grade-choice"
      :aria-current="current === undefined ? 'true' : undefined"
      @click="choose(null)"
      >Toutes les classes <span class="grade-count">{{ total }}</span></RouterLink
    >
    <RouterLink
      v-for="choice in choices"
      :key="choice.id"
      :to="gradeAddress(choice.id)"
      class="grade-choice"
      :aria-current="choice.id === current ? 'true' : undefined"
      @click="choose(choice.id)"
      >{{ choice.name }} <span class="grade-count">{{ choice.courseCount }}</span></RouterLink
    >
  </nav>
</template>

<style scoped>
.grade-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0 1.5rem;
}

.grade-choice {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  padding: 0 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
  white-space: nowrap;
}

.grade-choice:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.grade-choice[aria-current] {
  border-color: var(--color-accent);
  box-shadow: inset 0 0 0 1px var(--color-accent);
  font-weight: 600;
}

.grade-choice:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.grade-count {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
  font-weight: 400;
}
</style>
