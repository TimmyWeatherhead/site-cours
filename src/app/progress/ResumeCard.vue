<script setup lang="ts">
/**
 * « $ reprendre » (3): the last course visited and not read yet, with the
 * section being read and how far down the text, and a link that opens the
 * course at that section. Nothing is shown when there is nothing to take up.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { courseToResume } from './readingProgress.ts'
import { useReadingProgress } from './useReadingProgress.ts'

const props = defineProps<{ catalog: CatalogDocument }>()

const { progress } = useReadingProgress()

const titles = computed(() => {
  const titles = new Map<string, string>()
  for (const subject of props.catalog.subjects)
    for (const chapter of subject.chapters)
      for (const course of chapter.courses) titles.set(course.id, course.title)
  return titles
})

const resume = computed(() => {
  const found = courseToResume(progress.value, new Set(titles.value.keys()))
  if (!found) return null
  const { id, course } = found
  return {
    title: titles.value.get(id) ?? id,
    section: course.section?.title ?? null,
    percent: course.percent,
    to: `${COURSE_ROUTE}/${id}${course.section ? `#${course.section.anchor}` : ''}`,
  }
})
</script>

<template>
  <section v-if="resume" class="resume-card" aria-labelledby="resume-title">
    <div class="resume-text">
      <p class="resume-prompt" aria-hidden="true">$ reprendre</p>
      <h2 id="resume-title" class="resume-title">
        <span class="visually-hidden">Reprendre : </span>{{ resume.title }}
      </h2>
      <p class="resume-where">
        <template v-if="resume.section">§ {{ resume.section }} · </template>lu à
        {{ resume.percent }} %
      </p>
      <div class="resume-meter" aria-hidden="true">
        <i :style="{ '--reading': resume.percent / 100 }"></i>
      </div>
    </div>
    <RouterLink :to="resume.to" class="resume-link"
      >Reprendre<span aria-hidden="true"> →</span></RouterLink
    >
  </section>
</template>

<style scoped>
.resume-card {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
  align-items: center;
  margin: 1rem 0 1.5rem;
  padding: 1rem 1.2rem;
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  border-radius: 0.9rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.resume-text {
  flex: 1;
  min-width: 14rem;
}

.resume-prompt {
  margin: 0;
  color: var(--color-green);
  font-family: var(--font-code);
  font-size: 0.78rem;
}

.resume-title {
  margin: 0.2rem 0 0;
  font-size: 1.05rem;
}

.resume-where {
  margin: 0.15rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.resume-meter {
  width: 100%;
  height: 6px;
  margin-top: 0.5rem;
  overflow: hidden;
  border-radius: 3px;
  background: var(--color-border);
}

.resume-meter i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
  transform: scaleX(var(--reading, 0));
  transform-origin: left;
}

.resume-link {
  margin-left: auto;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-accent);
  border-radius: 0.5rem;
  color: var(--color-accent);
  font-family: var(--font-code);
  font-size: 0.85rem;
  font-weight: 500;
  text-decoration: none;
}

.resume-link:hover {
  background: color-mix(in srgb, var(--color-accent) 12%, transparent);
}
</style>
