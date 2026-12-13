<script setup lang="ts">
/**
 * « Lire au niveau » (reading levels B + C) in the head of a course: the
 * visitor picks a school year among those the course is written for (its own
 * year and the two before it); the course is then explained
 * for that year (words explained, deep sections folded, see the course page)
 * and, when the course belongs to a later year, the path of courses to read
 * before it is shown with their reading time. The passages written for
 * several years change at once (src/reading/ui/levelText.ts); a printed page
 * or PDF names the level it was read at in its head.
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

const { grade, choose } = useReaderGrade()
const MINUTES_PER_HOUR = 60

/** Only the years the course is written for: its own and the two before it. */
const choices = computed(() =>
  readingChoices(props.guide, props.courseId, grade.value ?? undefined),
)
const reader = computed(() => choices.value.reader)
const courseGrade = computed(() => choices.value.course)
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

function onChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  choose(value === '' ? null : value)
}
</script>

<template>
  <section class="reading-level" aria-label="Niveau de lecture">
    <label class="reading-level-choice">
      <span class="reading-level-prompt reading-choice-label">Lire au niveau</span>
      <select class="reading-choice" :value="reader?.id ?? ''" @change="onChange">
        <option v-for="option in choices.easier" :key="option.id" :value="option.id">
          {{ option.name }}
        </option>
        <option value="">{{ courseGrade?.name ?? 'du cours' }} (classe du cours)</option>
      </select>
    </label>
    <span v-if="courseGrade" class="reading-level-course"
      >classe du cours : {{ courseGrade.name }}</span
    >
    <p class="reading-level-printed">
      Lu au niveau : {{ reader?.name ?? courseGrade?.name ?? 'du cours' }}
    </p>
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
  </section>
</template>

<style scoped>
.reading-level {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.75rem;
  margin: 0.5rem 0 0;
}

.reading-level-choice {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 0.4rem;
}

.reading-level-prompt,
.reading-level-course {
  font-family: var(--font-code);
  font-size: 0.875rem;
  color: var(--color-muted);
}

.reading-level-prompt::before {
  content: '$ ' / '';
  color: var(--color-green);
}

.reading-path {
  flex-basis: 100%;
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
.reading-level-printed {
  display: none;
}

@media print {
  .reading-level-choice,
  .reading-path {
    display: none;
  }

  .reading-level-printed {
    display: block;
    margin: 0;
    font-weight: 600;
  }
}
</style>
