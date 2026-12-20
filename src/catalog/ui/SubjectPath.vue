<script setup lang="ts">
/**
 * The courses of a subject in reading order, chapter after chapter (a chapter
 * is a « fil rouge » in most subjects), each with its school year. The list is
 * read from the published catalog, so a course dropped into a chapter shows up
 * here without any page to edit (asked by Timmy on 2026-12-20). Folded at
 * first: the path pages above it explain the way.
 */
import { computed, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useReadingGuideSource } from '../../reading/ui/readingGuideSource.ts'
import type { ReadingGuideDocument } from '../../reading/application/readingGuide.ts'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import type { SubjectDocument } from '../application/contentDocuments.ts'
import { isLesson } from '../domain/pageKind.ts'

const props = defineProps<{ subject: SubjectDocument }>()

const chapters = computed(() =>
  props.subject.chapters.filter((chapter) => isLesson(chapter.id) && chapter.courses.length > 0),
)
const total = computed(() =>
  chapters.value.reduce((sum, chapter) => sum + chapter.courses.length, 0),
)

const guide = shallowRef<ReadingGuideDocument | null>(null)
useReadingGuideSource()
  ?.loadReadingGuide()
  .then(
    (loaded) => (guide.value = loaded),
    () => (guide.value = null),
  )
function gradeOf(courseId: string): string | undefined {
  const rank = guide.value?.courses[courseId]?.gradeRank
  return guide.value?.grades.find((grade) => grade.rank === rank)?.name
}
</script>

<template>
  <details v-if="total > 0" class="subject-path">
    <summary>{{ total > 1 ? `Les ${total} cours` : 'Le cours' }}, dans l'ordre</summary>
    <section v-for="chapter in chapters" :key="chapter.id">
      <h3>{{ chapter.name }}</h3>
      <ol>
        <li v-for="course in chapter.courses" :key="course.id">
          <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.title }}</RouterLink>
          <span v-if="gradeOf(course.id)" class="grade">{{ gradeOf(course.id) }}</span>
        </li>
      </ol>
    </section>
  </details>
</template>

<style scoped>
.subject-path {
  margin: 1rem 0 0;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-surface);
}

.subject-path summary {
  font-weight: 600;
  cursor: pointer;
}

.subject-path h3 {
  margin: 1rem 0 0.4rem;
  color: var(--color-accent);
  font-family: var(--font-code);
  font-size: 0.95rem;
  font-weight: 500;
}

.subject-path ol {
  margin: 0;
  padding-left: 2rem;
}

.subject-path li {
  margin: 0.3rem 0;
}

.subject-path li a {
  color: var(--color-text);
  text-decoration: none;
}

.subject-path li a:hover {
  color: var(--color-accent);
}

.grade {
  margin-left: 0.5rem;
  padding: 0 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
}
</style>
