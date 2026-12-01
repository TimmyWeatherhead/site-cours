<script setup lang="ts">
/**
 * Provisional home page (iteration 1): every subject, chapter and course of
 * the catalog, in its order, so that a visitor can open a course. The real
 * navigation (side bar, levels, tags) comes in iteration 2.
 */
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import { useContentRepository } from './contentRepository.ts'

type PageState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'loading' })

browseCatalog(useContentRepository()).then(
  (result) => (state.value = result),
  () => (state.value = { status: 'error' }),
)
</script>

<template>
  <main class="home-page">
    <h1 class="aurora-title">Cours</h1>
    <p v-if="state.status === 'loading'" aria-live="polite">Chargement des cours…</p>

    <template v-else-if="state.status === 'found'">
      <p v-if="state.catalog.subjects.length === 0">Aucun cours n'est publié pour l'instant.</p>
      <section v-for="subject in state.catalog.subjects" :key="subject.id">
        <h2 class="section-mark">{{ subject.name }}</h2>
        <p v-if="subject.description">{{ subject.description }}</p>
        <section v-for="chapter in subject.chapters" :key="chapter.id">
          <h3>{{ chapter.name }}</h3>
          <p v-if="chapter.description">{{ chapter.description }}</p>
          <ul class="course-cards">
            <li v-for="course in chapter.courses" :key="course.id" class="card">
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`" class="course-title">{{
                course.title
              }}</RouterLink>
              <p v-if="course.summary" class="summary">{{ course.summary }}</p>
            </li>
          </ul>
        </section>
      </section>
    </template>

    <p v-else-if="state.status === 'unsupported-format'" role="alert">
      Le site a été mis à jour : recharge la page.
    </p>

    <p v-else role="alert">
      Les cours n'ont pas pu être chargés. Vérifie ta connexion puis recharge la page.
    </p>
  </main>
</template>

<style scoped>
.home-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

h2 {
  margin-top: 2rem;
  letter-spacing: -0.02em;
}

/* Chapters in the code font, as in the side bar. */
h3 {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.9rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.course-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 0.75rem;
  list-style: none;
  padding: 0;
}

.course-title {
  color: var(--color-text);
  font-weight: 600;
  text-decoration: none;
}

.course-title:hover {
  color: var(--color-accent);
}

.summary {
  margin: 0.375rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
