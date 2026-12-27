<script setup lang="ts">
/**
 * « Ma classe », above the plan of the subjects and on the page of a subject:
 * every school year with its number of courses, and « Toutes ». Each year is a
 * link to its own address, so its list can be shared; a click also keeps the
 * year for the next visit, which opening a shared link does not do. The years
 * stay on one line, which slides sideways on a phone.
 */
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import type { GradeChoice } from '../application/gradeCourses.ts'
import { useVisitorGrade } from './visitorGrade.ts'

const props = defineProps<{
  choices: readonly GradeChoice[]
  /** Year whose courses are shown; none for every year. */
  current?: string
  /** Number of courses of every year together. */
  total: number
  /** Address of the list of one year, or of every year (null). */
  addressOf: (gradeId: string | null) => RouteLocationRaw
  /** The choice takes the place of the page in the history (page of a subject). */
  replace?: boolean
}>()

const { choose } = useVisitorGrade()

/** The year chosen is in sight, whatever its place on the line. */
const line = useTemplateRef<HTMLElement>('line')
async function revealCurrent() {
  await nextTick()
  const choice = line.value?.querySelector<HTMLElement>('[aria-current]')
  if (!line.value || !choice) return
  line.value.scrollLeft =
    choice.offsetLeft - line.value.offsetLeft - (line.value.clientWidth - choice.offsetWidth) / 2
}
onMounted(revealCurrent)
watch(() => props.current, revealCurrent)
</script>

<template>
  <nav ref="line" class="grade-picker" aria-label="Choisir sa classe">
    <RouterLink
      :to="addressOf(null)"
      :replace="replace"
      class="grade-choice"
      :aria-current="current === undefined ? 'true' : undefined"
      @click="choose(null)"
      >Toutes <span class="grade-count">{{ total }}</span></RouterLink
    >
    <RouterLink
      v-for="choice in choices"
      :key="choice.id"
      :to="addressOf(choice.id)"
      :replace="replace"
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
  gap: 0.5rem;
  margin: 0.875rem calc(-1 * max(1rem, 2.4vw));
  /* Room for the focus outline, which a sliding line would cut. */
  padding: 4px max(1rem, 2.4vw);
  overflow-x: auto;
  scrollbar-width: none;
}

.grade-choice {
  display: inline-flex;
  flex: none;
  gap: 0.4rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.875rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
  white-space: nowrap;
}

.grade-choice:hover {
  border-color: var(--color-text);
}

.grade-choice[aria-current] {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-background);
  font-weight: 650;
}

.grade-count {
  font-size: 0.875rem;
  font-weight: 400;
}

.grade-choice:not([aria-current]) .grade-count {
  color: var(--color-muted);
}
</style>
