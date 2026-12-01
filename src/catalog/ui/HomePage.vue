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
    <h1>Cours</h1>
    <p v-if="state.status === 'loading'" aria-live="polite">Chargement des cours…</p>

    <template v-else-if="state.status === 'found'">
      <p v-if="state.catalog.subjects.length === 0">Aucun cours n'est publié pour l'instant.</p>
      <section v-for="subject in state.catalog.subjects" :key="subject.id">
        <h2>{{ subject.name }}</h2>
        <p v-if="subject.description">{{ subject.description }}</p>
        <section v-for="chapter in subject.chapters" :key="chapter.id">
          <h3>{{ chapter.name }}</h3>
          <p v-if="chapter.description">{{ chapter.description }}</p>
          <ul>
            <li v-for="course in chapter.courses" :key="course.id">
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.title }}</RouterLink>
              <span v-if="course.summary" class="summary"> : {{ course.summary }}</span>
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

.summary {
  color: var(--color-muted);
}
</style>
