<script setup lang="ts">
/**
 * List of the courses: every subject, chapter and course of the catalog, in
 * its order; or, given a subject (`/matiere/informatique`), only its courses,
 * under its name. The breadcrumb of a course leads to its chapter here
 * (`/matiere/informatique#chapitre-python`): the page goes to that chapter's
 * title once the list has loaded. A click anywhere on a course card opens the course, except
 * on its star, which adds it to the favorites. The
 * full list starts with the course to take up again, if any (3).
 *
 * The full list shows only the courses of a school year when one is chosen
 * (GradePicker.vue) or named by the address (`/classe/terminale`).
 *
 * The home page has tabs (~/Cours, ~/Parcours, ~/Métiers): this page shows the
 * « Cours » tab, and the « Parcours » tab, with the path chapter of each subject
 * and its courses in reading order (SubjectPath.vue), read from the catalog: a
 * new course is there as soon as it is published.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch, watchEffect } from 'vue'
import { RouterLink } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { chapterAnchor, COURSE_ROUTE, SUBJECT_ROUTE } from '../application/contentPaths.ts'
import { countCourses } from '../application/filterCatalog.ts'
import {
  coursesOfGrade,
  gradeChoices,
  gradeTitle,
  shownGrade,
} from '../application/gradeCourses.ts'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import ResumeCard from '../../app/progress/ResumeCard.vue'
import HomeTabs from '../../app/home/HomeTabs.vue'
import { subjectsWithPath } from '../../app/home/homeTabs.ts'
import { PATH_CHAPTER_ID } from '../domain/pageKind.ts'
import type { SubjectDocument } from '../application/contentDocuments.ts'
import GradePicker from './GradePicker.vue'
import SubjectPath from './SubjectPath.vue'
import { useContentRepository } from './contentRepository.ts'
import FavoriteButton from '../../favorites/ui/FavoriteButton.vue'
import { setPageTitle } from './pageTitle.ts'
import { useVisitorGrade } from './visitorGrade.ts'

const props = withDefaults(
  defineProps<{
    subject?: string
    tab?: 'courses' | 'paths'
    /** School year named by the address, whose courses are shown. */
    grade?: string
  }>(),
  {
    subject: undefined,
    grade: undefined,
    tab: 'courses',
  },
)

type PageState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'loading' })

const repository = useContentRepository()
function load() {
  state.value = { status: 'loading' }
  browseCatalog(repository).then(
    (result) => (state.value = result),
    () => (state.value = { status: 'error' }),
  )
}
load()

const { gradeId: chosenGradeId } = useVisitorGrade()
const fullList = computed(() => props.subject === undefined && props.tab === 'courses')
const grades = computed(() =>
  state.value.status === 'found' ? gradeChoices(state.value.catalog) : [],
)
/** The school year whose courses are shown, on the full list only. */
const grade = computed(() =>
  fullList.value ? shownGrade(grades.value, props.grade, chosenGradeId.value) : undefined,
)
const courseCount = computed(() =>
  state.value.status === 'found'
    ? state.value.catalog.subjects.reduce((total, subject) => total + countCourses(subject), 0)
    : 0,
)

/** The subjects shown, or undefined when the asked subject does not exist. */
const subjects = computed(() => {
  if (state.value.status !== 'found') return []
  const all = state.value.catalog.subjects
  if (props.tab === 'paths') return subjectsWithPath(all)
  if (props.subject === undefined) {
    return grade.value ? coursesOfGrade(all, grade.value.id) : all
  }
  const found = all.find((subject) => subject.id === props.subject)
  return found ? [found] : undefined
})
/** The chapters shown as cards: all of them, or only the path chapter in the « Parcours » tab. */
function cardChapters(subject: SubjectDocument) {
  return props.tab === 'paths'
    ? subject.chapters.filter((chapter) => chapter.id === PATH_CHAPTER_ID)
    : subject.chapters
}
const subjectName = computed(() =>
  props.subject === undefined ? undefined : subjects.value?.[0]?.name,
)

const subjectMissing = computed(
  () => state.value.status === 'found' && subjects.value === undefined,
)

watchEffect(() => {
  if (props.tab === 'paths') setPageTitle('Parcours')
  else if (props.subject === undefined) {
    setPageTitle(grade.value ? gradeTitle(grade.value.name) : undefined)
  } else setPageTitle(subjectMissing.value ? 'Matière introuvable' : subjectName.value)
})
onBeforeUnmount(() => setPageTitle())

/** The list arrives after the address: an anchor (`#chapitre-python`) is reached once it is shown. */
watch(
  () => state.value.status,
  async (status) => {
    if (status !== 'found' || window.location.hash === '') return
    await nextTick()
    const anchor = decodeURIComponent(window.location.hash.slice(1))
    window.document.getElementById(anchor)?.scrollIntoView()
  },
)
</script>

<template>
  <main class="home-page">
    <HomeTabs v-if="subject === undefined" :current="tab" />
    <h1
      v-if="state.status === 'loading' || (state.status === 'found' && !subjectMissing)"
      class="aurora-title"
    >
      {{ subjectName ?? (tab === 'paths' ? 'Parcours' : grade ? gradeTitle(grade.name) : 'Cours') }}
    </h1>
    <p v-if="tab === 'paths'" class="tab-intro">
      Par où commencer, dans quel ordre lire : le parcours de chaque matière.
    </p>
    <p v-if="state.status === 'loading'" aria-live="polite">Chargement des cours…</p>

    <ErrorNotice
      v-else-if="subjectMissing"
      kind="not-found"
      :path="`${SUBJECT_ROUTE}/${subject}`"
      title="Matière introuvable"
      message="Cette matière n'existe pas."
    />

    <template v-else-if="state.status === 'found'">
      <ResumeCard v-if="subject === undefined && tab === 'courses'" :catalog="state.catalog" />
      <GradePicker
        v-if="fullList && grades.length > 0"
        :choices="grades"
        :current="grade?.id"
        :total="courseCount"
      />
      <p v-if="subjects?.length === 0">Aucun cours n'est publié pour l'instant.</p>
      <section v-for="subject in subjects" :key="subject.id">
        <h2 v-if="!subjectName" class="section-mark">{{ subject.name }}</h2>
        <p v-if="subject.description">{{ subject.description }}</p>
        <section v-for="chapter in cardChapters(subject)" :key="chapter.id" class="chapter">
          <h3 :id="subjectName ? chapterAnchor(chapter.id) : undefined">{{ chapter.name }}</h3>
          <p v-if="chapter.description">{{ chapter.description }}</p>
          <ul class="course-cards">
            <li v-for="course in chapter.courses" :key="course.id" class="card">
              <FavoriteButton
                :course-id="course.id"
                :title="course.title"
                compact
                class="card-star"
              />
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`" class="course-title">{{
                course.title
              }}</RouterLink>
              <p v-if="course.summary" class="summary">{{ course.summary }}</p>
            </li>
          </ul>
        </section>
        <SubjectPath v-if="tab === 'paths'" :subject="subject" />
      </section>
    </template>

    <ErrorNotice
      v-else-if="state.status === 'unsupported-format'"
      kind="updated"
      title="Site mis à jour"
      message="Le site a été mis à jour : recharge la page."
    />

    <ErrorNotice
      v-else
      kind="network"
      title="Chargement impossible"
      message="Les cours n'ont pas pu être chargés. Vérifie ta connexion puis réessaie."
      @retry="load"
    />
  </main>
</template>

<style scoped>
/*
 * The column grows with the screen, from 48 rem to 72 rem: on a wide screen
 * a third column of cards fits, and the free margins on each side hold the
 * decoration (src/decor).
 */
.home-page {
  --home-column-min: 48rem;
  --home-column-share: 52vw;
  --home-column-max: 72rem;
  --card-min-width: 16rem;

  max-width: clamp(var(--home-column-min), var(--home-column-share), var(--home-column-max));
  margin: 0 auto;
  padding: 1rem;
}

.tab-intro {
  color: var(--color-muted);
}

h2 {
  margin-top: 2rem;
  letter-spacing: -0.02em;
}

/*
 * Between two chapters, the gradient line of the name of the site (SiteName),
 * centred and fading at both ends, with room around it.
 */
.chapter + .chapter {
  position: relative;
  margin-top: 2.5rem;
  padding-top: 2rem;
}

.chapter + .chapter::before {
  position: absolute;
  top: 0;
  right: 10%;
  left: 10%;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--color-accent),
    var(--color-violet),
    transparent
  );
  content: '';
}

/* Chapters in the code font, as in the side bar, in blue. */
h3 {
  color: var(--color-accent);
  font-family: var(--font-code);
  font-size: 1rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.course-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--card-min-width), 1fr));
  gap: 0.75rem;
  list-style: none;
  padding: 0;
}

/* The link of the title covers the whole card: a click anywhere opens the course. */
.card {
  position: relative;
}

/* The star of the card, in its top right corner, above the link; the title makes room for it. */
.card-star {
  float: right;
  margin: -0.35rem -0.35rem 0 0.5rem;
}

.course-title {
  color: var(--color-text);
  font-weight: 600;
  text-decoration: none;
}

.course-title::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  content: '';
}

.card:hover .course-title {
  color: var(--color-accent);
}

.course-title:focus-visible {
  outline: none;
}

.card:has(.course-title:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.summary {
  margin: 0.375rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
