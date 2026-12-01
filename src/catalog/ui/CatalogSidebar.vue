<script setup lang="ts">
/**
 * Side bar of the site (V01): every subject, chapter and course of the
 * catalog, in its order, with the course being read marked. A subject leads
 * to the list of its courses. Shown beside the
 * page on wide screens, behind the « Menu » button on small ones (App.vue).
 */
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { COURSE_ROUTE, SUBJECT_ROUTE } from '../application/contentPaths.ts'
import { useContentRepository } from './contentRepository.ts'

type SidebarState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }
const state = ref<SidebarState>({ status: 'loading' })

browseCatalog(useContentRepository()).then(
  (result) => (state.value = result),
  () => (state.value = { status: 'error' }),
)
</script>

<template>
  <nav aria-label="Catalogue" class="catalog-sidebar">
    <p v-if="state.status === 'loading'" class="muted">Chargement du catalogue…</p>

    <ul v-else-if="state.status === 'found'" class="subjects">
      <li v-for="subject in state.catalog.subjects" :key="subject.id">
        <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`" class="subject-name">{{
          subject.name
        }}</RouterLink>
        <ul class="chapters">
          <li v-for="chapter in subject.chapters" :key="chapter.id">
            <span class="chapter-name">{{ chapter.name }}</span>
            <ul class="courses">
              <li v-for="course in chapter.courses" :key="course.id">
                <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.title }}</RouterLink>
              </li>
            </ul>
          </li>
        </ul>
      </li>
    </ul>

    <p v-else-if="state.status === 'unsupported-format'" role="alert">
      Le site a été mis à jour : recharge la page.
    </p>

    <p v-else role="alert">Le catalogue n'a pas pu être chargé.</p>
  </nav>
</template>

<style scoped>
.catalog-sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.subject-name {
  display: block;
  margin-top: 1rem;
  padding: 0.2rem 0.6rem;
  border-radius: 0.5rem;
  color: var(--color-text);
  font-weight: 700;
  text-decoration: none;
}

.subject-name:hover {
  color: var(--color-accent);
}

.subject-name[aria-current='page'] {
  background: color-mix(in srgb, var(--color-accent) 14%, transparent);
  color: var(--color-accent);
}

.chapter-name {
  display: block;
  margin-top: 0.75rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.courses a {
  display: block;
  margin-top: 0.125rem;
  padding: 0.3rem 0.6rem;
  border-radius: 0.5rem;
  color: var(--color-text);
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

.muted {
  color: var(--color-muted);
}
</style>
