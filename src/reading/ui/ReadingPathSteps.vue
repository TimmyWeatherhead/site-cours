<script setup lang="ts">
/**
 * For a course read at an earlier year than its own (« Lire au niveau »): the
 * courses to read before it, in order, with their reading time.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import {
  atReaderPace,
  readingChoices,
  type ReadingGuideDocument,
} from '../application/readingGuide.ts'
import { readingPath } from '../domain/readingPath.ts'
import { useReaderGrade } from './readerGrade.ts'

const props = defineProps<{
  guide: ReadingGuideDocument
  courseId: string
}>()

const { grade } = useReaderGrade()
const MINUTES_PER_HOUR = 60

const reader = computed(
  () => readingChoices(props.guide, props.courseId, grade.value ?? undefined).reader,
)
const path = computed(() =>
  reader.value === undefined
    ? { steps: [], minutes: 0 }
    : readingPath(props.courseId, atReaderPace(props.guide, reader.value.id), reader.value.rank),
)

/** « 1 h 35 » or « 40 min ». */
function duration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  return hours === 0 ? `${rest} min` : `${hours} h ${String(rest).padStart(2, '0')}`
}
</script>

<template>
  <div v-if="path.steps.length > 0" class="reading-path">
    <p>
      Depuis <b>{{ reader?.name }}</b>, lis d'abord ces cours (≈ {{ duration(path.minutes) }}) :
    </p>
    <ol>
      <li v-for="step in path.steps" :key="step.id">
        <RouterLink :to="`${COURSE_ROUTE}/${step.id}`">{{ step.title }}</RouterLink>
      </li>
      <li class="reading-path-here">ce cours</li>
    </ol>
  </div>
</template>

<style scoped>
.reading-path {
  margin: 0.5rem 0 0;
  border: 1px solid var(--color-orange);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-orange) 10%, transparent);
  padding: 0.75rem 1rem;
}

.reading-path p {
  margin: 0 0 0.5rem;
}

.reading-path ol {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.reading-path li {
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-surface);
  padding: 0.125rem 0.625rem;
}

.reading-path li + li::before {
  content: '→ ' / '';
  color: var(--color-orange);
}

.reading-path-here {
  font-weight: 700;
}

@media print {
  .reading-path {
    display: none;
  }
}
</style>
