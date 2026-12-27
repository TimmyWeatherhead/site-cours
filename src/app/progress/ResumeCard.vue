<script setup lang="ts">
/**
 * « Reprendre » (use case N7): the last course visited and not read yet, with
 * the section being read and how far down the text, in the colour of its
 * subject. The whole line opens the course at that section. Nothing is shown
 * when there is nothing to take up.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { courseToResume } from './readingProgress.ts'
import { useReadingProgress } from './useReadingProgress.ts'

const props = defineProps<{ catalog: CatalogDocument }>()

const { progress } = useReadingProgress()

const started = computed(() => {
  const courses = new Map<string, { title: string; subjectId: string }>()
  for (const subject of props.catalog.subjects)
    for (const chapter of subject.chapters)
      for (const course of chapter.courses)
        courses.set(course.id, { title: course.title, subjectId: subject.id })
  return courses
})

const resume = computed(() => {
  const found = courseToResume(progress.value, new Set(started.value.keys()))
  if (!found) return null
  const { id, course } = found
  return {
    ...started.value.get(id)!,
    section: course.section?.title ?? null,
    percent: course.percent,
    to: `${COURSE_ROUTE}/${id}${course.section ? `#${course.section.anchor}` : ''}`,
  }
})
</script>

<template>
  <RouterLink v-if="resume" :to="resume.to" class="resume-card" :data-subject="resume.subjectId">
    <span class="resume-text">
      <span class="resume-title">{{ resume.title }}</span>
      <span class="resume-where"
        ><template v-if="resume.section">{{ resume.section }}, </template>lu à
        {{ resume.percent }} %</span
      >
    </span>
    <span class="resume-action">Reprendre</span>
  </RouterLink>
</template>

<style scoped>
.resume-card {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  align-items: center;
  margin: 1rem 0 1.5rem;
  padding: 0.75rem 1rem;
  border-left: 8px solid var(--tint);
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
}

.resume-text {
  display: grid;
  flex: 1 1 14rem;
}

.resume-title {
  font-weight: 650;
}

.resume-where {
  color: var(--color-muted);
  font-size: 0.9375rem;
}

.resume-action {
  font-weight: 650;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
