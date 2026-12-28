<script setup lang="ts">
/**
 * Page « Parcours »: the path pages of each subject, then its courses in
 * reading order (SubjectPath.vue), read from the catalog, so a new course is
 * there as soon as it is published.
 */
import { computed, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import BackToCourses from '../../navigation/ui/BackToCourses.vue'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import { PATH_CHAPTER_ID, subjectsWithPath } from '../domain/pageKind.ts'
import CatalogError from './CatalogError.vue'
import { setPageTitle } from './pageTitle.ts'
import SubjectPath from './SubjectPath.vue'
import { useCatalog } from './useCatalog.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

const { state, catalog, load } = useCatalog()
const paths = computed(() =>
  subjectsWithPath(catalog.value?.subjects ?? []).map((subject) => ({
    subject,
    pages: subject.chapters
      .filter((chapter) => chapter.id === PATH_CHAPTER_ID)
      .flatMap((chapter) => chapter.courses),
  })),
)

setPageTitle('Parcours')
onBeforeUnmount(() => setPageTitle())
</script>

<template>
  <main class="paths-page">
    <template v-if="state.status === 'loading' || catalog">
      <div class="share-row">
        <BackToCourses />
        <ShareButton />
      </div>
      <h1 class="page-title">Parcours</h1>
      <p class="intro">Par où commencer, dans quel ordre lire : le parcours de chaque matière.</p>
    </template>
    <p v-if="state.status === 'loading'" class="loading" aria-live="polite">
      Chargement des cours…
    </p>
    <template v-else-if="catalog">
      <section
        v-for="{ subject, pages } in paths"
        :key="subject.id"
        class="path"
        :data-subject="subject.id"
      >
        <h2>{{ subject.name }}</h2>
        <ul v-if="pages.length > 0">
          <li v-for="page in pages" :key="page.id">
            <RouterLink :to="`${COURSE_ROUTE}/${page.id}`">{{ page.title }}</RouterLink>
            <p v-if="page.summary">{{ page.summary }}</p>
          </li>
        </ul>
        <SubjectPath :subject="subject" />
      </section>
    </template>
    <CatalogError v-else :updated="state.status === 'unsupported-format'" @retry="load" />
  </main>
</template>

<style scoped>
.paths-page {
  max-width: 56rem;
  margin: 0 auto;
  padding: 0.5rem 1rem 1rem;
}

.intro {
  color: var(--color-muted);
}

.path {
  margin-top: 2rem;
  padding-left: 1rem;
  border-left: 8px solid var(--tint);
}

h2 {
  margin: 0 0 0.5rem;
  color: var(--tint);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  padding: 0.4rem 0;
}

li a {
  color: var(--color-text);
  font-weight: 600;
}

li p {
  margin: 0.15rem 0 0;
  color: var(--color-muted);
  font-size: 0.9375rem;
}
</style>
