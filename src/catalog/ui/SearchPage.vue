<script setup lang="ts">
/**
 * Search page (V04): the words searched live in the address (`?q=`), so a
 * search can be shared; each course found links to the section where the
 * words were found, with an excerpt of it.
 */
import { onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { COURSE_ROUTE, SEARCH_ROUTE } from '../application/contentPaths.ts'
import type { CourseFound, SearchCoursesResult } from '../application/searchCourses.ts'
import { useCourseSearch } from './courseSearch.ts'
import { setPageTitle } from './pageTitle.ts'

const props = defineProps<{
  /** Words searched, from the address. */
  query?: string
}>()

const search = useCourseSearch()
const router = useRouter()
const words = ref(props.query ?? '')
type PageState =
  SearchCoursesResult | { status: 'idle' } | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'idle' })

let lastRequest = 0
watch(
  () => props.query ?? '',
  async (query) => {
    words.value = query
    setPageTitle(query.trim() === '' ? 'Recherche' : `Recherche : ${query.trim()}`)
    const request = ++lastRequest
    if (query.trim() === '') {
      state.value = { status: 'idle' }
      return
    }
    state.value = { status: 'loading' }
    let result: PageState
    try {
      result = await search(query)
    } catch {
      result = { status: 'error' }
    }
    if (request === lastRequest) state.value = result
  },
  { immediate: true },
)

onBeforeUnmount(() => setPageTitle())

function submit() {
  const query = words.value.trim()
  void router.push({ path: SEARCH_ROUTE, query: query === '' ? {} : { q: query } })
}

const linkTo = (found: CourseFound) =>
  `${COURSE_ROUTE}/${found.course.id}${found.section.anchor ? `#${found.section.anchor}` : ''}`

const placeOf = (found: CourseFound) =>
  [found.subject.name, found.chapter.name, found.section.heading]
    .filter((part) => part !== null)
    .join(' › ')
</script>

<template>
  <main class="search-page">
    <h1>Recherche</h1>
    <form role="search" class="search-form" @submit.prevent="submit">
      <label for="search-words">Rechercher dans les cours</label>
      <input id="search-words" v-model="words" type="search" name="q" autocomplete="off" />
      <button type="submit">Rechercher</button>
    </form>

    <p v-if="state.status === 'loading'" aria-live="polite">Recherche en cours…</p>

    <template v-else-if="state.status === 'found'">
      <p v-if="state.results.length === 0" role="status">
        Aucun cours ne correspond à « {{ props.query?.trim() }} ».
      </p>
      <ol v-else class="results">
        <li v-for="found in state.results" :key="found.course.id">
          <RouterLink :to="linkTo(found)" class="result-title">{{ found.course.title }}</RouterLink>
          <p class="result-place">{{ placeOf(found) }}</p>
          <p class="result-excerpt">{{ found.excerpt }}</p>
        </li>
      </ol>
    </template>

    <p v-else-if="state.status === 'unsupported-format'" role="alert">
      Le site a été mis à jour : recharge la page.
    </p>

    <p v-else-if="state.status === 'error'" role="alert">
      La recherche n'a pas pu être chargée. Vérifie ta connexion puis recharge la page.
    </p>
  </main>
</template>

<style scoped>
.search-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.search-form label {
  flex-basis: 100%;
}

.search-form input {
  flex: 1;
  min-width: 12rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.search-form button {
  padding: 0.5rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.results {
  list-style: none;
  padding: 0;
}

.results li {
  padding: 1rem 0;
  border-bottom: 1px solid var(--color-border);
}

.result-title {
  font-size: 1.125rem;
  font-weight: 600;
}

.result-place,
.result-excerpt {
  margin: 0.25rem 0 0;
}

.result-place {
  color: var(--color-muted);
  font-size: 0.875rem;
}
</style>
