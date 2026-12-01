<script setup lang="ts">
/**
 * Page of one course (visitor reads a course): where it sits, its title,
 * its summary, its table of contents and its rendered content.
 */
import { ref, watch } from 'vue'
import { openCourse, type OpenCourseResult } from '../application/openCourse.ts'
import { useContentRepository } from './contentRepository.ts'

const props = defineProps<{
  /** Course id from the URL, e.g. `informatique/python/poo`. */
  id: string
}>()

const repository = useContentRepository()
type PageState = OpenCourseResult | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'loading' })

let lastRequest = 0
watch(
  () => props.id,
  async (id) => {
    const request = ++lastRequest
    state.value = { status: 'loading' }
    let result: PageState
    try {
      result = await openCourse(repository, id)
    } catch {
      result = { status: 'error' }
    }
    // A newer id may have been asked while this one was loading.
    if (request === lastRequest) state.value = result
  },
  { immediate: true },
)
</script>

<template>
  <main class="course-page">
    <p v-if="state.status === 'loading'" aria-live="polite">Chargement du cours…</p>

    <template v-else-if="state.status === 'found'">
      <nav aria-label="Fil d'Ariane" class="breadcrumb">
        {{ state.subject.name }} › {{ state.chapter.name }}
      </nav>
      <h1>{{ state.summary.title }}</h1>
      <p v-if="state.summary.summary" class="summary">{{ state.summary.summary }}</p>

      <nav v-if="state.document.toc.length > 0" aria-label="Sommaire" class="toc">
        <ul>
          <li
            v-for="entry in state.document.toc"
            :key="entry.anchor"
            :style="{ marginInlineStart: `${entry.depth - 1}em` }"
          >
            <a :href="`#${entry.anchor}`">{{ entry.number }} {{ entry.text }}</a>
          </li>
        </ul>
      </nav>

      <!-- Built from Markdown with raw HTML disabled (html: false): no author HTML gets here. -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <article class="course-content" v-html="state.document.html"></article>
    </template>

    <template v-else-if="state.status === 'not-found'">
      <h1>Cours introuvable</h1>
      <p>Ce cours n'existe pas ou n'est plus publié.</p>
    </template>

    <p v-else-if="state.status === 'unsupported-format'" role="alert">
      Le site a été mis à jour : recharge la page.
    </p>

    <p v-else role="alert">
      Le cours n'a pas pu être chargé. Vérifie ta connexion puis recharge la page.
    </p>
  </main>
</template>

<style scoped>
.course-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

.breadcrumb,
.summary {
  color: #555;
}

.toc ul {
  list-style: none;
  padding: 0;
}
</style>
