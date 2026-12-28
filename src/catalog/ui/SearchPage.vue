<script setup lang="ts">
/**
 * Search page (V04, V05): the words searched and the filters chosen live in
 * the address, so a search can be shared; each course found links to the
 * section where the words were found, with an excerpt of it. With filters
 * and no words, every course within the filters is listed. A search started
 * here is set to the school year of the visitor (visitorGrade.ts), until they
 * choose « Toutes »; a shared address is followed as it is.
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { browseCatalog } from '../application/browseCatalog.ts'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import {
  searchFilterOptions,
  type CourseFound,
  type SearchCoursesResult,
  type SearchFilterOptions,
  type SearchFilters,
} from '../application/searchCourses.ts'
import { useContentRepository } from './contentRepository.ts'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import { useCourseSearch } from './courseSearch.ts'
import { setPageTitle } from './pageTitle.ts'
import { searchAddress } from './searchAddress.ts'
import { useVisitorGrade } from './visitorGrade.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

const props = defineProps<{
  /** Words searched, from the address. */
  query?: string
  /** Filters chosen, from the address. */
  filters?: SearchFilters
}>()

const search = useCourseSearch()
const repository = useContentRepository()
const router = useRouter()
const words = ref(props.query ?? '')
const chosen = ref<ChosenFilters>(emptyFilters())
const options = ref<SearchFilterOptions | null>(null)
type PageState =
  SearchCoursesResult | { status: 'idle' } | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'idle' })

/** Filters of the form; an empty one lets every course through. */
type ChosenFilters = { -readonly [Filter in keyof SearchFilters]-?: string }

function emptyFilters(): ChosenFilters {
  return { subject: '', chapter: '', tag: '', level: '', grade: '' }
}

const { gradeId: visitorGradeId } = useVisitorGrade()
/** The visitor asked for every school year: their own is no longer proposed. */
let everyGrade = false
/** The school year a new search starts from; none when it has no course. */
function proposedGrade(): string {
  const known = options.value?.grades.some((grade) => grade.id === visitorGradeId.value)
  return known && !everyGrade ? (visitorGradeId.value ?? '') : ''
}

const chapters = computed(
  () =>
    options.value?.chapters.filter(
      (chapter) => chosen.value.subject === '' || chapter.subject === chosen.value.subject,
    ) ?? [],
)

const field = useTemplateRef<HTMLInputElement>('field')

// The filters are a help: without the catalog, the search by words still works.
onMounted(async () => {
  // Opened from the header, before any search: ready to type.
  if (state.value.status === 'idle') field.value?.focus()
  try {
    const result = await browseCatalog(repository)
    if (result.status === 'found') {
      options.value = searchFilterOptions(result.catalog)
      if (state.value.status === 'idle') chosen.value.grade = proposedGrade()
    }
  } catch {
    options.value = null
  }
})

let lastRequest = 0
async function run(query: string, filters: SearchFilters) {
  words.value = query
  chosen.value = { ...emptyFilters(), ...filters }
  setPageTitle(query.trim() === '' ? 'Recherche' : `Recherche : ${query.trim()}`)
  const request = ++lastRequest
  if (query.trim() === '' && Object.keys(filters).length === 0) {
    state.value = { status: 'idle' }
    chosen.value.grade = proposedGrade()
    return
  }
  state.value = { status: 'loading' }
  let result: PageState
  try {
    result = await search(query, filters)
  } catch {
    result = { status: 'error' }
  }
  if (request === lastRequest) state.value = result
}
watch(
  () => [props.query ?? '', props.filters ?? {}] as const,
  ([query, filters]) => run(query, filters),
  { immediate: true },
)

onBeforeUnmount(() => setPageTitle())

function submit() {
  void router.push(searchAddress(words.value, chosen.value))
}

function chooseGrade() {
  everyGrade = chosen.value.grade === ''
  submit()
}

/** Same words and other filters, in every school year. */
function searchEveryGrade() {
  chosen.value.grade = ''
  chooseGrade()
}

function chooseSubject() {
  if (!chapters.value.some((chapter) => chapter.id === chosen.value.chapter)) {
    chosen.value.chapter = ''
  }
  submit()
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
    <div class="share-row">
      <h1 class="page-title">Recherche</h1>
      <ShareButton />
    </div>
    <form role="search" class="search-form" @submit.prevent="submit">
      <label for="search-words">Rechercher dans les cours, par mots ou par ID</label>
      <input
        id="search-words"
        ref="field"
        v-model="words"
        type="search"
        name="q"
        autocomplete="off"
      />
      <button type="submit">Rechercher</button>

      <fieldset v-if="options" class="search-filters">
        <legend>Filtres</legend>
        <div>
          <label for="search-subject">Matière</label>
          <select
            id="search-subject"
            v-model="chosen.subject"
            name="matiere"
            @change="chooseSubject"
          >
            <option value="">Toutes</option>
            <option v-for="subject in options.subjects" :key="subject.id" :value="subject.id">
              {{ subject.name }}
            </option>
          </select>
        </div>
        <div>
          <label for="search-chapter">Chapitre</label>
          <select id="search-chapter" v-model="chosen.chapter" name="chapitre" @change="submit">
            <option value="">Tous</option>
            <option v-for="chapter in chapters" :key="chapter.id" :value="chapter.id">
              {{ chapter.name }}
            </option>
          </select>
        </div>
        <div>
          <label for="search-tag">Étiquette</label>
          <select id="search-tag" v-model="chosen.tag" name="etiquette" @change="submit">
            <option value="">Toutes</option>
            <option v-for="tag in options.tags" :key="tag" :value="tag">{{ tag }}</option>
          </select>
        </div>
        <div>
          <label for="search-level">Niveau</label>
          <select id="search-level" v-model="chosen.level" name="niveau" @change="submit">
            <option value="">Tous</option>
            <option v-for="level in options.levels" :key="level.id" :value="level.id">
              {{ level.label }}
            </option>
          </select>
        </div>
        <div v-if="options.grades.length > 0">
          <label for="search-grade">Classe</label>
          <select id="search-grade" v-model="chosen.grade" name="classe" @change="chooseGrade">
            <option value="">Toutes</option>
            <option v-for="grade in options.grades" :key="grade.id" :value="grade.id">
              {{ grade.name }}
            </option>
          </select>
        </div>
      </fieldset>
    </form>

    <p v-if="state.status === 'loading'" aria-live="polite">Recherche en cours…</p>

    <template v-else-if="state.status === 'found'">
      <p v-if="state.results.length === 0" role="status">
        <template v-if="props.query?.trim()">
          Aucun cours ne correspond à « {{ props.query.trim() }} ».
        </template>
        <template v-else>Aucun cours ne correspond à ces filtres.</template>
      </p>
      <button
        v-if="state.results.length === 0 && props.filters?.grade"
        type="button"
        class="every-grade"
        @click="searchEveryGrade"
      >
        Chercher dans toutes les classes
      </button>
      <ol v-if="state.results.length > 0" class="results">
        <li v-for="found in state.results" :key="found.course.id" class="card">
          <RouterLink :to="linkTo(found)" class="result-title">{{ found.course.title }}</RouterLink>
          <p class="result-place">{{ placeOf(found) }}</p>
          <p v-if="found.course.reference" class="result-reference">
            ID : {{ found.course.reference }}
          </p>
          <p class="result-excerpt">{{ found.excerpt }}</p>
        </li>
      </ol>
    </template>

    <ErrorNotice
      v-else-if="state.status === 'unsupported-format'"
      kind="updated"
      heading="h2"
      title="Site mis à jour"
      message="Le site a été mis à jour : recharge la page."
    />

    <ErrorNotice
      v-else-if="state.status === 'error'"
      kind="network"
      heading="h2"
      title="Chargement impossible"
      message="La recherche n'a pas pu être chargée. Vérifie ta connexion puis réessaie."
      @retry="run(query ?? '', filters ?? {})"
    />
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
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.search-form input:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 1rem color-mix(in srgb, var(--color-accent) 35%, transparent);
}

.search-form button {
  padding: 0.5rem 1rem;
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, transparent);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
  box-shadow: 0 0 1rem color-mix(in srgb, var(--color-accent) 25%, transparent);
}

.every-grade {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border: 1px solid var(--color-accent);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
}

.search-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  flex-basis: 100%;
  margin: 0.5rem 0 0;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-surface) 50%, transparent);
}

.search-filters div {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.search-filters select {
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.results {
  display: grid;
  gap: 0.75rem;
  list-style: none;
  padding: 0;
}

.result-title {
  color: var(--color-text);
  font-size: 1.125rem;
  font-weight: 600;
  text-decoration: none;
}

.result-place,
.result-reference,
.result-excerpt {
  margin: 0.25rem 0 0;
}

.result-title:hover {
  color: var(--color-accent);
}

.result-place {
  color: var(--color-muted);
  font-size: 0.8rem;
}

.result-reference {
  color: var(--color-muted);
  font-size: 0.8rem;
}
</style>
