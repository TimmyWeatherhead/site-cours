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
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { COURSE_ROUTE, SUBJECT_ROUTE } from '../application/contentPaths.ts'
import { countCourses, filterSubjects } from '../application/filterCatalog.ts'
import { useContentRepository } from './contentRepository.ts'
import LoadError from './LoadError.vue'
import { ABOUT_LINKS, SITE_LINKS, sectionLabel } from '../../navigation/domain/menuSections.ts'
import FavoriteList from '../../favorites/ui/FavoriteList.vue'
import {
  currentMenuBranch,
  lessonsByGrade,
  subjectLessons,
  type GradeLessons,
} from '../application/sidebarSections.ts'
import type { SubjectDocument } from '../application/contentDocuments.ts'
import {
  allCoursesBranch,
  chapterBranch,
  gradeBranch,
  subjectBranch,
  type MenuBranch,
} from '../../navigation/domain/menuFolding.ts'
import { revealInMenu } from '../../navigation/ui/revealInMenu.ts'
import { useMenuFolding } from '../../navigation/ui/useMenuFolding.ts'
import type { ReadingGuideDocument } from '../../reading/application/readingGuide.ts'
import { useReadingGuideSource } from '../../reading/ui/readingGuideSource.ts'
import SidebarTips from './SidebarTips.vue'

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

/**
 * Folding (asked by Timmy on 2026-12-16, navigation/domain/menuFolding.ts):
 * the menu unfolds on the page being read and on the last branch the visitor
 * unfolded, one level at a time. With a single subject, it is unfolded at first.
 */
const route = useRoute()
const folding = useMenuFolding()
const nav = ref<HTMLElement | null>(null)
watch(
  [() => route.path, () => state.value.status],
  async () => {
    if (state.value.status !== 'found') return
    const all = state.value.catalog.subjects
    if (all.length === 1) folding.reveal(subjectBranch(all[0]!.id))
    folding.reveal(currentMenuBranch(all, route.path))
    // The course being read comes into view inside the menu.
    await nextTick()
    revealInMenu(nav.value?.querySelector('.courses [aria-current="page"]'))
  },
  { immediate: true },
)

function isOpen(branch: MenuBranch): boolean {
  return filtering.value || folding.isOpen(branch)
}

/** School years of the courses (reading guide), to sort « Tous les cours » by year. */
const guide = shallowRef<ReadingGuideDocument | null>(null)
useReadingGuideSource()
  ?.loadReadingGuide()
  .then(
    (loaded) => (guide.value = loaded),
    () => (guide.value = null),
  )
function gradeGroups(subject: SubjectDocument): readonly GradeLessons[] {
  const courses = guide.value?.courses ?? {}
  return lessonsByGrade(subject, guide.value?.grades ?? [], (id) => courses[id]?.gradeRank ?? null)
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
  <nav ref="nav" aria-label="Catalogue" class="catalog-sidebar">
    <!-- Every page of the site, top to bottom: site, favorites, tips, subjects, about. -->
    <p class="section-heading" aria-hidden="true">
      <span class="hash">#</span> {{ sectionLabel('site') }}
    </p>
    <ul class="home-links" aria-label="Pages du site">
      <li v-for="link in SITE_LINKS" :key="link.route">
        <RouterLink
          :to="link.route"
          :aria-current="route.path === link.route ? 'page' : undefined"
          class="home-link"
          ><span class="home-link-prompt" aria-hidden="true">{{ link.prompt }}</span
          >{{ link.label }}</RouterLink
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
      <SidebarTips v-if="!filtering" :subjects="state.catalog.subjects" />

      <p v-if="!filtering" class="section-heading" aria-hidden="true">
        <span class="hash">#</span> {{ sectionLabel('subjects') }}
      </p>
      <ul class="subjects" aria-label="Matières">
        <li v-for="subject in subjects" :key="subject.id" class="subject">
          <div class="row">
            <button
              type="button"
              class="subject-toggle"
              :aria-expanded="isOpen(subjectBranch(subject.id))"
              :aria-label="`${subject.name} : déplier ou replier`"
              :disabled="filtering"
              @click="folding.toggle(subjectBranch(subject.id))"
            >
              <span class="chevron" aria-hidden="true"></span>
            </button>
            <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`" class="subject-name">{{
              subject.name
            }}</RouterLink>
            <span class="count">{{ countCourses(subject) }}<span class="unit"> cours</span></span>
          </div>
          <ul class="chapters" :hidden="!isOpen(subjectBranch(subject.id))">
            <li v-if="!filtering" class="all-courses">
              <button
                type="button"
                class="all-courses-toggle"
                :aria-expanded="isOpen(allCoursesBranch(subject.id))"
                @click="folding.toggle(allCoursesBranch(subject.id))"
              >
                <span class="chevron" aria-hidden="true"></span>
                <span class="all-courses-name">Tous les cours</span>
                <span class="count"
                  >{{ subjectLessons(subject).length }}<span class="unit"> cours</span></span
                >
              </button>
              <!-- Sorted by school year, each year folded on its own (one level at a time). -->
              <ul class="grades" :hidden="!isOpen(allCoursesBranch(subject.id))">
                <li v-for="grade in gradeGroups(subject)" :key="grade.id" class="grade">
                  <button
                    type="button"
                    class="grade-toggle"
                    :aria-expanded="isOpen(gradeBranch(subject.id, grade.id))"
                    @click="folding.toggle(gradeBranch(subject.id, grade.id))"
                  >
                    <span class="chevron" aria-hidden="true"></span>
                    <span class="grade-name">{{ grade.name }}</span>
                    <span class="count"
                      >{{ grade.lessons.length }}<span class="unit"> cours</span></span
                    >
                  </button>
                  <ul class="all-courses-list" :hidden="!isOpen(gradeBranch(subject.id, grade.id))">
                    <li v-for="lesson in grade.lessons" :key="lesson.id">
                      <RouterLink :to="`${COURSE_ROUTE}/${lesson.id}`"
                        >{{ lesson.title
                        }}<span class="lesson-chapter"
                          ><span class="visually-hidden">, </span>{{ lesson.chapter }}</span
                        ></RouterLink
                      >
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
            <li v-for="chapter in subject.chapters" :key="chapter.id" class="chapter">
              <button
                type="button"
                class="chapter-toggle"
                :aria-expanded="isOpen(chapterBranch(subject.id, chapter.id))"
                :disabled="filtering"
                @click="folding.toggle(chapterBranch(subject.id, chapter.id))"
              >
                <span class="chevron" aria-hidden="true"></span>
                <span class="chapter-name">{{ chapter.name }}</span>
                <span class="count"
                  >{{ chapter.courses.length }}<span class="unit"> cours</span></span
                >
              </button>
              <ul class="courses" :hidden="!isOpen(chapterBranch(subject.id, chapter.id))">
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

    <p class="section-heading about-heading" aria-hidden="true">
      <span class="hash">#</span> {{ sectionLabel('about') }}
    </p>
    <ul class="home-links about-links" aria-label="À propos">
      <li v-for="link in ABOUT_LINKS" :key="link.route">
        <RouterLink
          :to="link.route"
          :aria-current="route.path === link.route ? 'page' : undefined"
          class="home-link"
          ><span class="home-link-prompt" aria-hidden="true">{{ link.prompt }}</span
          >{{ link.label }}</RouterLink
        >
      </li>
    </ul>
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

/* Short heading of each part of the menu, in the code font. */
.section-heading {
  margin: 1.25rem 0 0.4rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.section-heading:first-child {
  margin-top: 0;
}

.hash {
  color: var(--color-violet);
}

.about-heading {
  margin-top: 1.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-border);
}

.catalog-sidebar .home-links.about-links {
  border-bottom: none;
}

/* The pages of the site, on a line or two above the filter. */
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
.chapter-toggle,
.all-courses-toggle,
.grade-toggle {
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
.chapter-toggle:hover:not(:disabled),
.all-courses-toggle:hover,
.grade-toggle:hover {
  color: var(--color-accent);
}

.subject-toggle:focus-visible,
.chapter-toggle:focus-visible,
.all-courses-toggle:focus-visible,
.grade-toggle:focus-visible {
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

.chapter-toggle,
.all-courses-toggle {
  gap: 0.5rem;
  width: 100%;
  margin-top: 0.75rem;
  padding: 0.15rem 0.4rem;
  border-radius: 0.4rem;
  text-align: start;
}

.chapter-toggle .chevron,
.all-courses-toggle .chevron,
.grade-toggle .chevron {
  width: 0.35rem;
  height: 0.35rem;
}

.chapter-name,
.all-courses-name {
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

.all-courses-name {
  color: var(--color-accent);
}

.all-courses-list a {
  display: block;
  margin-top: 0.125rem;
  padding: 0.3rem 0.6rem 0.3rem 1.4rem;
  border-radius: 0.5rem;
  color: var(--color-text);
  text-decoration: none;
}

.all-courses-list a:hover,
.all-courses-list a[aria-current='page'] {
  color: var(--color-accent);
}

.grades {
  margin-inline-start: 0.6rem;
  padding-inline-start: 0.5rem;
  border-inline-start: 1px solid var(--color-border);
}

.grade-toggle {
  gap: 0.5rem;
  width: 100%;
  margin-top: 0.5rem;
  padding: 0.15rem 0.4rem;
  border-radius: 0.4rem;
  text-align: start;
}

.grade-name {
  flex: 1;
  color: var(--color-violet);
  font-family: var(--font-code);
  font-size: 0.78rem;
  letter-spacing: 0.04em;
}

.lesson-chapter {
  display: block;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.72rem;
}

.no-match {
  margin-top: 1rem;
}
</style>
