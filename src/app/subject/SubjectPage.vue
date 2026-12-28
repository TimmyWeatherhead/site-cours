<script setup lang="ts">
/**
 * Page of a subject (`/matiere/informatique`, use cases N2 to N4): its top in
 * the colour of its cell on the plan, the school years, then its chapters, with
 * how many courses each holds and how many are read. One chapter is open at a
 * time (openChapter.ts): its courses show under it on a phone, beside the list
 * on a computer. The breadcrumb of a course leads to its chapter here
 * (`/matiere/informatique#chapitre-python`).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  CHAPTER_ANCHOR_PREFIX,
  chapterAnchor,
  GRADE_QUERY,
  gradeAddress,
  subjectAddress,
} from '../../catalog/application/contentPaths.ts'
import { countCourses } from '../../catalog/application/filterCatalog.ts'
import {
  coursesOfGrade,
  gradeChoices,
  shownGrade,
  subjectGradeChoices,
} from '../../catalog/application/gradeCourses.ts'
import { chapterTitle } from '../../catalog/domain/menuTitles.ts'
import CatalogError from '../../catalog/ui/CatalogError.vue'
import GradePicker from '../../catalog/ui/GradePicker.vue'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { useCatalog } from '../../catalog/ui/useCatalog.ts'
import { useVisitorGrade } from '../../catalog/ui/visitorGrade.ts'
import { helpsProjects } from '../../navigation/domain/menuSections.ts'
import BackToCourses from '../../navigation/ui/BackToCourses.vue'
import ProjectLink from '../../navigation/ui/ProjectLink.vue'
import ErrorNotice from '../errors/ErrorNotice.vue'
import { courseState, courseToResume } from '../progress/readingProgress.ts'
import { useReadingProgress } from '../progress/useReadingProgress.ts'
import ChapterThread from './ChapterThread.vue'
import { chapterToOpen, keepChapterChoice, readChapterChoice } from './openChapter.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

const props = defineProps<{ subject: string }>()

/** From this width the courses of the open chapter show beside the list. */
const WIDE_SCREEN = '(min-width: 50rem)'

const route = useRoute()
const { state, catalog, load } = useCatalog()
const { progress } = useReadingProgress()
const { gradeId: chosenGradeId } = useVisitorGrade()

const whole = computed(() => catalog.value?.subjects.find(({ id }) => id === props.subject))
const missing = computed(() => catalog.value !== undefined && whole.value === undefined)

/** The year named by the address of a shared link, else the usual one of the visitor. */
const addressGrade = computed(() => {
  const asked = route.query[GRADE_QUERY]
  return typeof asked === 'string' ? asked : undefined
})
const grade = computed(() =>
  catalog.value
    ? shownGrade(gradeChoices(catalog.value), addressGrade.value, chosenGradeId.value)
    : undefined,
)
const grades = computed(() =>
  catalog.value && whole.value
    ? subjectGradeChoices(catalog.value, whole.value, grade.value?.id)
    : [],
)
const shown = computed(() => {
  if (!whole.value || !grade.value) return whole.value
  return coursesOfGrade([whole.value], grade.value.id)[0]
})
const addressOfGrade = (gradeId: string | null) => ({
  path: subjectAddress(props.subject),
  ...(gradeId === null ? {} : { query: { [GRADE_QUERY]: gradeId } }),
})

const chapters = computed(() =>
  (shown.value?.chapters ?? []).map((chapter) => ({
    chapter,
    title: chapterTitle(chapter.name),
    readCount: chapter.courses.filter(({ id }) => courseState(progress.value, id) === 'read')
      .length,
  })),
)
const courseCount = computed(() => (shown.value ? countCourses(shown.value) : 0))
const readCount = computed(() =>
  chapters.value.reduce((total, chapter) => total + chapter.readCount, 0),
)
const readWords = (count: number) => `${count} ${count > 1 ? 'lus' : 'lu'}`

/** The course started last in this subject, among those shown. */
const resumed = computed(() => {
  const place = new Map(
    chapters.value.flatMap(({ chapter }) =>
      chapter.courses.map((course) => [course.id, chapter.id] as const),
    ),
  )
  const courseId = courseToResume(progress.value, new Set(place.keys()))?.id
  return courseId === undefined ? undefined : { courseId, chapterId: place.get(courseId) }
})

const wideScreen = window.matchMedia?.(WIDE_SCREEN)
const beside = ref(wideScreen?.matches ?? true)
const followWidth = () => (beside.value = wideScreen?.matches ?? true)
onMounted(() => wideScreen?.addEventListener('change', followWidth))
onBeforeUnmount(() => wideScreen?.removeEventListener('change', followWidth))

const choice = ref(readChapterChoice(window.history))
const addressedChapter = computed(() => {
  const anchor = decodeURIComponent(route.hash.slice(1))
  return anchor.startsWith(CHAPTER_ANCHOR_PREFIX)
    ? anchor.slice(CHAPTER_ANCHOR_PREFIX.length)
    : undefined
})
const openId = computed(() =>
  chapterToOpen(
    chapters.value.map(({ chapter }) => chapter.id),
    {
      chosen: choice.value,
      addressed: addressedChapter.value,
      resumed: resumed.value?.chapterId,
      beside: beside.value,
    },
  ),
)
const openChapter = computed(
  () => chapters.value.find(({ chapter }) => chapter.id === openId.value)?.chapter,
)

const list = useTemplateRef<HTMLElement>('list')
function choose(chapterId: string | null) {
  choice.value = chapterId
  keepChapterChoice(window.history, chapterId)
}
async function toggle(chapterId: string) {
  if (chapterId !== openId.value) choose(chapterId)
  else if (beside.value) return
  else choose(null)
  await nextTick()
  // The chapter closed above, or a longer one beside, must not leave the visitor elsewhere.
  const start = beside.value ? list.value : document.getElementById(chapterAnchor(chapterId))
  if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView()
}
/** Coming back from a course finds the same chapter open, even one that opened by itself. */
function keepOpenChapter() {
  if (openId.value !== undefined) choose(openId.value)
}

/** A chapter named by the address is reached once the list shows, unless the visitor comes back. */
async function reachAddressedChapter() {
  const comesBack = (window.history.state as { scroll?: unknown } | null)?.scroll
  if (!catalog.value || addressedChapter.value === undefined || comesBack) return
  await nextTick()
  document.getElementById(chapterAnchor(addressedChapter.value))?.scrollIntoView()
}
watch(catalog, reachAddressedChapter)
watch([() => props.subject, () => route.hash], () => {
  choice.value = readChapterChoice(window.history)
  void reachAddressedChapter()
})

watch([whole, missing], () =>
  setPageTitle(missing.value ? 'Matière introuvable' : whole.value?.name),
)
onBeforeUnmount(() => setPageTitle())
</script>

<template>
  <main class="subject-page" :data-subject="subject">
    <p v-if="state.status === 'loading'" class="band loading" aria-live="polite">
      Chargement des cours…
    </p>

    <ErrorNotice
      v-else-if="missing"
      class="band"
      kind="not-found"
      :path="subjectAddress(subject)"
      title="Matière introuvable"
      message="Cette matière n'existe pas."
    />

    <template v-else-if="whole">
      <header class="subject-head">
        <div class="band">
          <div class="share-row">
            <BackToCourses :to="addressGrade ? gradeAddress(addressGrade) : '/'" />
            <ShareButton />
          </div>
          <h1>{{ whole.name }}</h1>
          <p v-if="whole.description">{{ whole.description }}</p>
          <p class="subject-count">
            {{ courseCount }} cours<template v-if="readCount > 0"
              >, dont {{ readWords(readCount) }}</template
            >
          </p>
        </div>
      </header>
      <div class="band">
        <ProjectLink v-if="helpsProjects(subject)" />
        <GradePicker
          v-if="grades.length > 0"
          :choices="grades"
          :current="grade?.id"
          :total="countCourses(whole)"
          :address-of="addressOfGrade"
          replace
        />
        <p v-if="grade && chapters.length === 0" class="empty" role="status">
          Aucun cours de {{ grade.name }} dans cette matière. Choisis une autre classe.
        </p>
        <div v-else class="chapters" :class="{ beside }">
          <ul ref="list" class="chapter-list" aria-label="Chapitres">
            <li v-for="{ chapter, title, readCount: read } in chapters" :key="chapter.id">
              <h2>
                <button
                  :id="chapterAnchor(chapter.id)"
                  type="button"
                  class="chapter-button"
                  :aria-expanded="chapter.id === openId"
                  aria-controls="cours-du-chapitre"
                  @click="toggle(chapter.id)"
                >
                  <span class="chapter-name">{{ title.name }}</span>
                  <span v-if="title.number || read > 0" class="chapter-facts"
                    >{{ title.number }}<template v-if="title.number && read > 0">, </template
                    ><template v-if="read > 0"
                      >{{ readWords(read) }} sur {{ chapter.courses.length }}</template
                    ></span
                  >
                  <span class="chapter-count"
                    >{{ chapter.courses.length }}<span class="visually-hidden"> cours</span></span
                  >
                  <span v-if="read > 0" class="chapter-read" aria-hidden="true"
                    ><span :style="{ width: `${(read / chapter.courses.length) * 100}%` }"></span
                  ></span>
                </button>
              </h2>
              <ChapterThread
                v-if="!beside && chapter.id === openId"
                id="cours-du-chapitre"
                :chapter="chapter"
                :grades="catalog?.grades ?? []"
                :resumed-course-id="resumed?.courseId"
                @leave="keepOpenChapter"
              />
            </li>
          </ul>
          <section v-if="beside && openChapter" class="open-chapter" :aria-label="openChapter.name">
            <ChapterThread
              id="cours-du-chapitre"
              :key="openChapter.id"
              :chapter="openChapter"
              :grades="catalog?.grades ?? []"
              :resumed-course-id="resumed?.courseId"
              @leave="keepOpenChapter"
            />
          </section>
        </div>
      </div>
    </template>

    <CatalogError
      v-else
      class="band"
      :updated="state.status === 'unsupported-format'"
      @retry="load"
    />
  </main>
</template>

<style scoped>
.band {
  box-sizing: border-box;
  max-width: var(--page-width);
  margin-inline: auto;
  padding-inline: max(1rem, 2.4vw);
}

.subject-head {
  padding-block: 0.5rem 1.25rem;
  background: var(--tint);
  color: var(--color-background);
}

.subject-head :focus-visible {
  outline-color: var(--color-background);
}

h1 {
  margin: 0;
  font-size: clamp(1.75rem, 4.6vw, 3rem);
  letter-spacing: -0.025em;
  line-height: 1.05;
  overflow-wrap: break-word;
}

.subject-head p {
  max-width: 44em;
  margin: 0.5rem 0 0;
}

.subject-head .subject-count {
  font-weight: 650;
}

.chapter-list {
  margin: 0;
  padding: 0;
  list-style: none;
  scroll-margin-top: calc(var(--header-height, 0px) + 1rem);
}

.chapter-list > li {
  border-bottom: 1px solid var(--color-border);
}

h2 {
  margin: 0;
  font-size: inherit;
}

.chapter-button {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.125rem 1rem;
  align-content: center;
  width: 100%;
  min-height: 4rem;
  padding: 0.875rem 0;
  border: 0;
  background: none;
  color: var(--color-text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.chapter-name {
  font-size: 1.1875rem;
  font-weight: 650;
  line-height: 1.25;
}

.chapter-button:hover .chapter-name {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.chapter-button[aria-expanded='true'] .chapter-name {
  color: var(--tint);
}

.chapter-facts {
  grid-column: 1;
  color: var(--color-muted);
  font-size: 0.9375rem;
  font-weight: 400;
}

.chapter-count {
  position: relative;
  grid-row: 1 / span 2;
  grid-column: 2;
  align-self: center;
  font-size: 1.5rem;
  font-weight: 300;
}

.chapter-read {
  grid-column: 1 / -1;
  height: 3px;
  margin-top: 0.5rem;
  background: var(--color-border);
}

.chapter-read > span {
  display: block;
  height: 100%;
  background: var(--tint);
}

.empty {
  padding-block: 1rem 3rem;
  color: var(--color-muted);
}

/* The list stays in sight while the courses of a long chapter scroll by. */
.chapters.beside {
  display: grid;
  grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr);
  column-gap: clamp(2rem, 5vw, 4rem);
  align-items: start;
}

.beside .chapter-list {
  position: sticky;
  top: var(--header-height, 0px);
  max-height: calc(100vh - var(--header-height, 0px) - var(--bottom-bar));
  overflow-y: auto;
}

.beside .chapter-button {
  padding-right: 0.5rem;
}

.beside .chapter-name {
  font-size: 1.0625rem;
}

.open-chapter {
  padding-top: 0.875rem;
}

.chapter-button:focus-visible {
  outline-offset: -2px;
}
</style>
