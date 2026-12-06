<script setup lang="ts">
/**
 * Side bar of the site (V01): every subject, chapter and course of the
 * catalog, in its order, with the course being read marked. Each subject and
 * chapter folds, shows how many courses it holds, and only the subject being
 * read starts unfolded. A filter at the top keeps the courses that match.
 * The favorite courses, if any, come first. A subject leads to the list of its courses. Beside the page on wide
 * screens, in a drawer opened by the cube on small ones (App.vue).
 */
import { courseState, type CourseState } from '../../app/progress/readingProgress.ts'
import { useReadingProgress } from '../../app/progress/useReadingProgress.ts'
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { COURSE_ROUTE, SUBJECT_ROUTE } from '../application/contentPaths.ts'
import { countCourses, filterSubjects } from '../application/filterCatalog.ts'
import { useContentRepository } from './contentRepository.ts'
import LoadError from './LoadError.vue'
import { HOME_TABS } from '../../app/home/homeTabs.ts'
import FavoriteList from '../../favorites/ui/FavoriteList.vue'

type SidebarState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }
const state = ref<SidebarState>({ status: 'loading' })

const repository = useContentRepository()
function load() {
  state.value = { status: 'loading' }
  browseCatalog(repository).then(
    (result) => (state.value = result),
    () => (state.value = { status: 'error' }),
  )
}
load()

const filter = ref('')
const filtering = computed(() => filter.value.trim() !== '')
const subjects = computed(() =>
  state.value.status === 'found' ? filterSubjects(state.value.catalog.subjects, filter.value) : [],
)

/** Subject of the page being read: `/cours/<subject>/…` or `/matiere/<subject>`. */
const route = useRoute()
const currentSubject = computed(() => {
  for (const prefix of [`${COURSE_ROUTE}/`, `${SUBJECT_ROUTE}/`]) {
    if (route.path.startsWith(prefix)) return route.path.slice(prefix.length).split('/')[0]
  }
  return undefined
})

const openSubjects = reactive(new Set<string>())
const closedChapters = reactive(new Set<string>())
/** The subject being read unfolds; with a single subject, it is always unfolded at first. */
watch(
  [currentSubject, () => state.value.status],
  () => {
    if (currentSubject.value) openSubjects.add(currentSubject.value)
    if (state.value.status === 'found' && state.value.catalog.subjects.length === 1) {
      openSubjects.add(state.value.catalog.subjects[0]!.id)
    }
  },
  { immediate: true },
)

function subjectOpen(id: string): boolean {
  return filtering.value || openSubjects.has(id)
}
function chapterOpen(key: string): boolean {
  return filtering.value || !closedChapters.has(key)
}
function toggle(set: Set<string>, key: string) {
  if (set.has(key)) set.delete(key)
  else set.add(key)
}

/** Reading progress of each course (point 3): read, started, or not opened yet. */
const progress = useReadingProgress().progress
const READING_MARKS: Record<CourseState, string> = { read: '✓', started: '◐', new: '○' }
const READING_NAMES: Record<CourseState, string> = {
  read: ' (lu)',
  started: ' (commencé)',
  new: '',
}
</script>

<template>
  <nav aria-label="Catalogue" class="catalog-sidebar">
    <!-- The home page and its tabs, reachable from the menu as from the name in the header. -->
    <ul class="home-links" aria-label="Accueil">
      <li v-for="tab in HOME_TABS" :key="tab.id">
        <RouterLink
          :to="tab.route"
          :aria-current="route.path === tab.route ? 'page' : undefined"
          class="home-link"
          ><span class="home-link-prompt" aria-hidden="true">~/</span>{{ tab.label }}</RouterLink
        >
      </li>
    </ul>

    <p v-if="state.status === 'loading'" class="muted">Chargement du catalogue…</p>

    <template v-else-if="state.status === 'found'">
      <input
        v-model="filter"
        type="search"
        class="filter"
        aria-label="Filtrer les cours"
        placeholder="Filtrer les cours…"
        autocomplete="off"
      />

      <FavoriteList v-if="!filtering" :catalog="state.catalog" variant="sidebar" />

      <ul class="subjects">
        <li v-for="subject in subjects" :key="subject.id" class="subject">
          <div class="row">
            <button
              type="button"
              class="subject-toggle"
              :aria-expanded="subjectOpen(subject.id)"
              :aria-label="`${subject.name} : déplier ou replier`"
              :disabled="filtering"
              @click="toggle(openSubjects, subject.id)"
            >
              <span class="chevron" aria-hidden="true"></span>
            </button>
            <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`" class="subject-name">{{
              subject.name
            }}</RouterLink>
            <span class="count">{{ countCourses(subject) }}<span class="unit"> cours</span></span>
          </div>
          <ul class="chapters" :hidden="!subjectOpen(subject.id)">
            <li v-for="chapter in subject.chapters" :key="chapter.id" class="chapter">
              <button
                type="button"
                class="chapter-toggle"
                :aria-expanded="chapterOpen(`${subject.id}/${chapter.id}`)"
                :disabled="filtering"
                @click="toggle(closedChapters, `${subject.id}/${chapter.id}`)"
              >
                <span class="chevron" aria-hidden="true"></span>
                <span class="chapter-name">{{ chapter.name }}</span>
                <span class="count"
                  >{{ chapter.courses.length }}<span class="unit"> cours</span></span
                >
              </button>
              <ul class="courses" :hidden="!chapterOpen(`${subject.id}/${chapter.id}`)">
                <li v-for="course in chapter.courses" :key="course.id">
                  <RouterLink :to="`${COURSE_ROUTE}/${course.id}`"
                    ><span
                      class="reading-mark"
                      :class="`reading-${courseState(progress, course.id)}`"
                      aria-hidden="true"
                      >{{ READING_MARKS[courseState(progress, course.id)] }}</span
                    >{{ course.title
                    }}<span class="visually-hidden">{{
                      READING_NAMES[courseState(progress, course.id)]
                    }}</span></RouterLink
                  >
                </li>
              </ul>
            </li>
          </ul>
        </li>
      </ul>

      <p v-if="filtering && subjects.length === 0" class="no-match muted" role="status">
        Aucun cours ne correspond à « {{ filter.trim() }} ».
      </p>
    </template>

    <LoadError
      v-else-if="state.status === 'unsupported-format'"
      kind="updated"
      message="Le site a été mis à jour : recharge la page."
    />

    <LoadError v-else kind="network" message="Le catalogue n'a pas pu être chargé." @retry="load" />
  </nav>
</template>

<style scoped>
.reading-mark {
  display: inline-block;
  width: 1.1rem;
  margin-right: 0.3rem;
  /* Hangs in the margin: a title on two lines stays aligned under its first word. */
  margin-left: -1.4rem;
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.reading-read {
  color: var(--color-green);
}

.reading-started {
  color: var(--color-yellow);
}

.reading-new {
  color: var(--color-muted);
  opacity: 0.6;
}

.catalog-sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

/* The home page and its tabs, on one line above the filter. */
.catalog-sidebar .home-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.75rem;
  padding-bottom: 0.625rem;
  border-bottom: 1px solid var(--color-border);
}

.home-link {
  font-family: var(--font-code);
  font-size: 0.85rem;
  letter-spacing: 0;
  color: var(--color-text);
  text-decoration: none;
}

.home-link-prompt {
  color: var(--color-accent);
}

.home-link:hover,
.home-link[aria-current='page'] {
  color: var(--color-accent);
  text-decoration: underline;
  text-decoration-color: var(--color-violet);
  text-underline-offset: 0.3em;
}

.filter {
  box-sizing: border-box;
  width: 100%;
  margin-top: 1rem;
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.9rem;
}

.filter:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 1rem;
}

.subject-toggle,
.chapter-toggle {
  display: inline-flex;
  align-items: center;
  border: none;
  background: none;
  color: var(--color-muted);
  font: inherit;
  cursor: pointer;
}

.subject-toggle {
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.4rem;
}

.subject-toggle:disabled,
.chapter-toggle:disabled {
  cursor: default;
}

.subject-toggle:hover:not(:disabled),
.chapter-toggle:hover:not(:disabled) {
  color: var(--color-accent);
}

.subject-toggle:focus-visible,
.chapter-toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

/* A small chevron that points right when folded, down when unfolded. */
.chevron {
  width: 0.45rem;
  height: 0.45rem;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(-45deg);
  transition: transform 0.15s ease;
}

[aria-expanded='true'] > .chevron {
  transform: rotate(45deg);
}

@media (prefers-reduced-motion: reduce) {
  .chevron {
    transition: none;
  }
}

.subject-name {
  flex: 1;
  padding: 0.2rem 0.4rem;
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

/* The number of courses, as a small pill in the code font; « cours » is for screen readers. */
.count {
  flex: none;
  min-width: 1.5rem;
  padding: 0.05rem 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
  text-align: center;
}

.unit {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.chapters {
  margin-inline-start: 0.875rem;
  padding-inline-start: 0.5rem;
  border-inline-start: 1px solid var(--color-border);
}

.chapter-toggle {
  gap: 0.5rem;
  width: 100%;
  margin-top: 0.75rem;
  padding: 0.15rem 0.4rem;
  border-radius: 0.4rem;
  text-align: start;
}

.chapter-toggle .chevron {
  width: 0.35rem;
  height: 0.35rem;
}

.chapter-name {
  flex: 1;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.courses a {
  display: block;
  margin-top: 0.125rem;
  padding: 0.3rem 0.6rem 0.3rem 2rem;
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

.no-match {
  margin-top: 1rem;
}
</style>
