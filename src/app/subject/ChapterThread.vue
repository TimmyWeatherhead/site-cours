<script setup lang="ts">
/**
 * The courses of an open chapter, in reading order, linked by a line in the
 * colour of the subject (use case N4). The dot of a course is full when read,
 * half full when started, empty otherwise; the state is written too.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ChapterDocument, GradeDocument } from '../../catalog/application/contentDocuments.ts'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { menuTitles } from '../../catalog/domain/menuTitles.ts'
import FavoriteButton from '../../favorites/ui/FavoriteButton.vue'
import { courseState } from '../progress/readingProgress.ts'
import { useReadingProgress } from '../progress/useReadingProgress.ts'

const props = defineProps<{
  chapter: ChapterDocument
  grades: readonly GradeDocument[]
  /** Course started last in the subject: the one to take up again. */
  resumedCourseId?: string
}>()
/** The visitor opens a course: the page keeps this chapter open for the way back. */
defineEmits<{ leave: [] }>()

const { progress } = useReadingProgress()
const SUBTITLE_MARK = /^\s*:\s*/

const stops = computed(() => {
  const titles = menuTitles(props.chapter.courses.map((course) => course.title))
  return props.chapter.courses.map((course, index) => {
    const state = courseState(progress.value, course.id)
    const saved = progress.value.courses[course.id]
    const resumed = course.id === props.resumedCourseId
    const section = resumed && saved?.section ? `#${saved.section.anchor}` : ''
    const facts = [
      props.grades.find((grade) => grade.id === course.grade)?.name,
      state === 'read' ? 'lu' : undefined,
      state === 'started' ? `lu à ${saved?.percent ?? 0} %` : undefined,
    ].filter((fact) => fact !== undefined)
    return {
      course,
      state,
      resumed,
      title: titles[index]!.short,
      subtitle: titles[index]!.rest.replace(SUBTITLE_MARK, ''),
      facts: facts.join(', '),
      to: `${COURSE_ROUTE}/${course.id}${section}`,
    }
  })
})
</script>

<template>
  <div class="chapter-thread">
    <p v-if="chapter.description" class="chapter-description">{{ chapter.description }}</p>
    <ol>
      <li
        v-for="{ course, state, resumed, title, subtitle, facts, to } in stops"
        :key="course.id"
        class="stop"
        :class="state"
      >
        <RouterLink :to="to" class="course-link" @click="$emit('leave')">
          <span class="course-title">{{ title }}</span>
          <span v-if="subtitle" class="course-subtitle"
            ><span class="visually-hidden"> : </span>{{ subtitle }}</span
          >
          <span class="course-facts">
            {{ facts }}
            <span v-if="resumed" class="resume-here">Reprendre ici</span>
          </span>
        </RouterLink>
        <FavoriteButton :course-id="course.id" :title="course.title" compact />
      </li>
    </ol>
  </div>
</template>

<style scoped>
.chapter-thread {
  /* The star of a course stays near its name on a wide screen. */
  max-width: 56rem;
  padding: 0.25rem 0 1.5rem;
}

.chapter-description {
  max-width: 40em;
  margin: 0 0 0.75rem;
  color: var(--color-muted);
}

ol {
  margin: 0;
  padding: 0;
  list-style: none;
}

.stop {
  position: relative;
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding-left: 2.5rem;
}

/* The line, full up to the last course read in a row, pale after it. */
.stop::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0.6875rem;
  width: 6px;
  background: color-mix(in srgb, var(--tint) 32%, var(--color-background));
  content: '';
}

.stop.read::before {
  background: var(--tint);
}

.stop:first-child::before {
  top: 1.5rem;
}

.stop:last-child::before {
  bottom: calc(100% - 1.5rem);
}

.stop:only-child::before {
  display: none;
}

.stop::after {
  position: absolute;
  top: 0.75rem;
  left: 0.1875rem;
  box-sizing: border-box;
  width: 1.375rem;
  height: 1.375rem;
  border: 4px solid var(--tint);
  border-radius: 50%;
  background: var(--color-background);
  content: '';
}

.stop.read::after {
  background: var(--tint);
}

.stop.started::after {
  background: linear-gradient(90deg, var(--tint) 50%, var(--color-background) 50%);
}

.course-link {
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 3rem;
  box-sizing: border-box;
  align-content: center;
  padding: 0.625rem 0;
  color: var(--color-text);
  text-decoration: none;
}

.course-title {
  font-weight: 600;
  line-height: 1.35;
}

.course-link:hover .course-title {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.course-subtitle,
.course-facts {
  position: relative;
  color: var(--color-muted);
  font-size: 0.9375rem;
  line-height: 1.4;
}

.course-subtitle::first-letter {
  text-transform: uppercase;
}

.resume-here {
  margin-left: 0.5rem;
  color: var(--tint);
  font-weight: 650;
}

.stop :deep(.favorite-button) {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  margin-top: 0.25rem;
  border-color: transparent;
  background: none;
}
</style>
