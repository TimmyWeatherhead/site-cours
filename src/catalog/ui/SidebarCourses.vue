<script setup lang="ts">
/**
 * The courses of a chapter in the side menu, one line each: the title before
 * its « : » (the whole title in the tooltip and for screen readers), how far
 * the visitor has read, and the course being read marked.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { courseState, type CourseState } from '../../app/progress/readingProgress.ts'
import { useReadingProgress } from '../../app/progress/useReadingProgress.ts'
import type { CourseSummaryDocument } from '../application/contentDocuments.ts'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import { menuTitles } from '../domain/menuTitles.ts'

const props = defineProps<{ courses: readonly CourseSummaryDocument[] }>()

const progress = useReadingProgress().progress
const READING_MARKS: Record<CourseState, string> = { read: '✓', started: '◐', new: '○' }
const READING_NAMES: Record<CourseState, string> = {
  read: ' (lu)',
  started: ' (commencé)',
  new: '',
}

const lines = computed(() => {
  const titles = menuTitles(props.courses.map((course) => course.title))
  return props.courses.map((course, index) => ({
    course,
    title: titles[index]!,
    state: courseState(progress.value, course.id),
  }))
})
</script>

<template>
  <ul class="courses">
    <li v-for="{ course, title, state } in lines" :key="course.id">
      <RouterLink :to="`${COURSE_ROUTE}/${course.id}`" :title="course.title"
        ><span class="reading-mark" :class="`reading-${state}`" aria-hidden="true">{{
          READING_MARKS[state]
        }}</span
        ><span class="course-title"
          >{{ title.short
          }}<span class="visually-hidden">{{ title.rest }}{{ READING_NAMES[state] }}</span></span
        ></RouterLink
      >
    </li>
  </ul>
</template>

<style scoped>
.courses {
  margin: 0;
  padding: 0;
  list-style: none;
}

.courses a {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.35rem 0.5rem;
  border-radius: 0.5rem;
  color: var(--color-text);
  font-size: 0.92rem;
  line-height: 1.3;
  text-decoration: none;
}

.courses a:hover {
  color: var(--color-accent);
}

.courses a[aria-current='page'] {
  background: color-mix(in srgb, var(--color-accent) 14%, transparent);
  color: var(--color-accent);
  font-weight: 600;
}

/* One line for each course: a title still too long ends with « … ». */
.course-title {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reading-mark {
  flex: none;
  width: 0.9rem;
  font-family: var(--font-code);
  font-size: 0.75rem;
}

.reading-read {
  color: var(--color-green);
}

.reading-started {
  color: var(--color-yellow);
}

.reading-new {
  color: var(--color-muted);
  opacity: 0.6;
}
</style>
