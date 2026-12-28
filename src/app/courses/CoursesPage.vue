<script setup lang="ts">
/**
 * Page « Cours », the way into the site (use cases N1, N2 and N7): the school
 * years, the plan of the subjects, the course to take up again if any, then
 * the other ways in (Projet industriel, Parcours, Tips). With a school year, chosen or
 * named by the address (`/classe/terminale`), the plan counts only its courses.
 */
import { computed, nextTick, onBeforeUnmount, watch, watchEffect } from 'vue'
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'
import {
  COURSE_ROUTE,
  GRADE_QUERY,
  gradeAddress,
  PROJECT_MAP_ROUTE,
  subjectAddress,
  TIPS_ANCHOR,
} from '../../catalog/application/contentPaths.ts'
import { countCourses } from '../../catalog/application/filterCatalog.ts'
import {
  coursesOfGrade,
  gradeChoices,
  gradeTitle,
  shownGrade,
} from '../../catalog/application/gradeCourses.ts'
import { tipSheets } from '../../catalog/application/sidebarSections.ts'
import CatalogError from '../../catalog/ui/CatalogError.vue'
import GradePicker from '../../catalog/ui/GradePicker.vue'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { useCatalog } from '../../catalog/ui/useCatalog.ts'
import { useVisitorGrade } from '../../catalog/ui/visitorGrade.ts'
import { PAGES_UNDER_THE_PLAN } from '../../navigation/domain/menuSections.ts'
import ProjectLink from '../../navigation/ui/ProjectLink.vue'
import ResumeCard from '../progress/ResumeCard.vue'
import CoursePlan from './CoursePlan.vue'
import ShareButton from '../../sharing/ui/ShareButton.vue'

const props = defineProps<{
  /** School year named by the address, whose courses are shown. */
  grade?: string
}>()

const { state, catalog, load } = useCatalog()
const { gradeId: chosenGradeId } = useVisitorGrade()

const grades = computed(() => (catalog.value ? gradeChoices(catalog.value) : []))
const shown = computed(() => shownGrade(grades.value, props.grade, chosenGradeId.value))
const all = computed(() => catalog.value?.subjects ?? [])
const subjects = computed(() =>
  shown.value ? coursesOfGrade(all.value, shown.value.id) : all.value,
)
const courseCount = computed(() =>
  all.value.reduce((total, subject) => total + countCourses(subject), 0),
)
/** « Projet industriel » has its own band above the others. */
const otherPages = PAGES_UNDER_THE_PLAN.filter((page) => page.route !== PROJECT_MAP_ROUTE)
const tips = computed(() => tipSheets(all.value))

const addressOfGrade = (gradeId: string | null) => (gradeId === null ? '/' : gradeAddress(gradeId))
/** The year of a shared link goes on to the page of the subject, without replacing the usual one (C4). */
function addressOfSubject(subjectId: string): RouteLocationRaw {
  const path = subjectAddress(subjectId)
  const borrowed = shown.value && shown.value.id !== chosenGradeId.value
  return borrowed ? { path, query: { [GRADE_QUERY]: shown.value!.id } } : path
}

/** « Tips » in the footer and the menu of a course leads here, the sheets unfolded. */
const route = useRoute()
const tipsWanted = computed(() => route.hash === `#${TIPS_ANCHOR}`)
watch(
  [catalog, tipsWanted],
  async () => {
    if (!catalog.value || !tipsWanted.value) return
    await nextTick()
    document.getElementById(TIPS_ANCHOR)?.scrollIntoView?.()
  },
  { immediate: true },
)

watchEffect(() => setPageTitle(shown.value ? gradeTitle(shown.value.name) : undefined))
onBeforeUnmount(() => setPageTitle())
</script>

<template>
  <main class="courses-page">
    <div v-if="state.status === 'loading' || catalog" class="share-row">
      <h1 class="page-title">
        {{ shown ? gradeTitle(shown.name) : 'Cours' }}
      </h1>
      <ShareButton />
    </div>
    <p v-if="state.status === 'loading'" class="loading" aria-live="polite">
      Chargement des cours…
    </p>

    <template v-else-if="catalog">
      <GradePicker
        v-if="grades.length > 0"
        :choices="grades"
        :current="shown?.id"
        :total="courseCount"
        :address-of="addressOfGrade"
      />
      <p v-if="courseCount === 0">Aucun cours n'est publié pour l'instant.</p>
      <CoursePlan v-else :subjects="subjects" :address-of="addressOfSubject" />
      <ResumeCard :catalog="catalog" />
      <ProjectLink />

      <ul class="other-ways" aria-label="Autres entrées">
        <li v-for="page in otherPages" :key="page.route">
          <RouterLink :to="page.route" class="way">
            <span class="way-name">{{ page.label }}</span>
            <span class="way-purpose">{{ page.purpose }}</span>
          </RouterLink>
        </li>
        <li v-if="tips.length > 0">
          <details :id="TIPS_ANCHOR" class="tips" :open="tipsWanted">
            <summary class="way">
              <span class="way-name">Tips</span>
              <span class="way-purpose">Les fiches à garder sous la main</span>
            </summary>
            <section v-for="group in tips" :key="group.subjectId" :data-subject="group.subjectId">
              <h2>{{ group.subject }}</h2>
              <ul>
                <li v-for="sheet in group.sheets" :key="sheet.id">
                  <RouterLink :to="`${COURSE_ROUTE}/${sheet.id}`">{{ sheet.title }}</RouterLink>
                </li>
              </ul>
            </section>
          </details>
        </li>
      </ul>
    </template>

    <CatalogError v-else :updated="state.status === 'unsupported-format'" @retry="load" />
  </main>
</template>

<style scoped>
.courses-page {
  box-sizing: border-box;
  max-width: var(--page-width);
  margin: 0 auto;
  padding: 0.5rem max(1rem, 2.4vw) 1rem;
}

.other-ways {
  margin: 1.5rem 0 0;
  padding: 0;
  border-top: 1px solid var(--color-border);
  list-style: none;
}

.other-ways > li {
  border-bottom: 1px solid var(--color-border);
}

.way {
  display: grid;
  grid-template-columns: minmax(6rem, 9rem) 1fr;
  gap: 0.125rem 1rem;
  align-items: baseline;
  padding: 0.875rem 0;
  color: var(--color-text);
  text-decoration: none;
  cursor: pointer;
}

.way:hover .way-name {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.way-name {
  font-size: 1.1875rem;
  font-weight: 650;
}

.way-purpose {
  color: var(--color-muted);
}

.tips summary {
  list-style: none;
}

.tips {
  scroll-margin-top: calc(var(--header-height, 0px) + 1rem);
}

.tips summary::-webkit-details-marker {
  display: none;
}

.tips summary .way-purpose::after {
  content: ' +' / '';
}

.tips[open] summary .way-purpose::after {
  content: ' −' / '';
}

.tips section {
  margin-bottom: 1rem;
  padding-left: 1rem;
  border-left: 6px solid var(--tint);
}

.tips h2 {
  margin: 0 0 0.25rem;
  color: var(--tint);
  font-size: 1rem;
}

.tips section ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tips section a {
  display: block;
  padding: 0.4rem 0;
  color: var(--color-text);
}

@media (max-width: 29.99rem) {
  .way {
    grid-template-columns: 1fr;
  }
}
</style>
