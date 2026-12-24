<script setup lang="ts">
/** The courses of the site, at the moment of the project when they are of use. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { PhaseCourses } from '../application/projectCourses.ts'
import type { ProjectView } from '../application/projectView.ts'
import DocumentLinks from './DocumentLinks.vue'

const props = defineProps<{
  phases: readonly PhaseCourses[]
  view: ProjectView
  courseTitles: ReadonlyMap<string, string>
}>()
defineEmits<{ open: [id: string] }>()

const courseCount = computed(() =>
  props.phases.reduce((sum, phase) => sum + phase.courses.length, 0),
)
const covered = computed(
  () =>
    props.view.lines.filter(({ document }) =>
      document.courses.some((id) => props.courseTitles.has(id)),
    ).length,
)
</script>

<template>
  <div>
    <p>
      {{ courseCount }} cours aident à écrire <strong>{{ covered }} documents</strong> sur les
      {{ view.lines.length }} de cette carte. Chaque cours est rangé à la première phase où il sert.
    </p>
    <section v-for="phase in phases" :key="phase.id">
      <h3>{{ phase.name }}</h3>
      <ul>
        <li v-for="{ course, lines } in phase.courses" :key="course.id">
          <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{
            courseTitles.get(course.id)
          }}</RouterLink>
          <p>{{ course.why }}</p>
          <details>
            <summary>
              {{ lines.length > 1 ? `Pour ${lines.length} documents` : 'Pour un document' }}
            </summary>
            <DocumentLinks
              :documents="
                lines.map(({ document, number }) => ({
                  id: document.id,
                  title: document.title,
                  number,
                }))
              "
              @open="$emit('open', $event)"
            />
          </details>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
h3 {
  margin: 1.25rem 0 0;
  padding-bottom: 0.3rem;
  border-bottom: 3px solid;
  border-image: linear-gradient(90deg, var(--color-accent), var(--color-violet), transparent) 1;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
  gap: 0 2rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  padding: 0.7rem 0;
  border-bottom: 1px solid var(--color-border);
}

li > a {
  font-weight: 650;
  text-decoration: none;
}

li > a:hover {
  text-decoration: underline;
}

li p {
  margin: 0.15rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

details {
  font-size: 0.9rem;
}

summary {
  padding: 0.45rem 0;
  cursor: pointer;
}
</style>
