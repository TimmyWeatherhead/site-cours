<script setup lang="ts">
/**
 * « S'entraîner » (use cases E1 to E6 validated by Timmy on 2026-12-26): the
 * visitor chooses a school year, a subject and a difficulty, does up to five
 * exercises drawn from the courses, then reads a summary. The session stays
 * in the tab, so it goes on after reading a course.
 *
 * Opened from a course (?bases=<course id>), the page checks its bases instead
 * (use cases B1 to B6): exercises from the courses to read before it.
 */
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch, watchEffect } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  CONTENT_SCHEMA_VERSION,
  type CatalogDocument,
} from '../../catalog/application/contentDocuments.ts'
import { BASES_QUERY, COURSE_ROUTE, REVIEW_ROUTE } from '../../catalog/application/contentPaths.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { useVisitorGrade } from '../../catalog/ui/visitorGrade.ts'
import type { ReadingGuideDocument } from '../../reading/application/readingGuide.ts'
import { useReadingGuideSource } from '../../reading/ui/readingGuideSource.ts'
import ErrorNotice from '../errors/ErrorNotice.vue'
import {
  EXERCISE_INDEX_VERSION,
  exercisesByCourse,
  matchingExercises,
  publishedExercises,
  type PublishedExercise,
  type TrainingChoice,
} from '../../exercises/application/exerciseIndex.ts'
import { drawBasesTest } from '../../exercises/domain/basesTest.ts'
import { dueExercises } from '../../exercises/domain/exerciseMarks.ts'
import {
  answerExercise,
  currentExercise,
  drawExercises,
  keepPublished,
  SESSION_SIZE,
  startSession,
  writeDraft,
  type Outcome,
  type TrainingSession,
} from '../../exercises/domain/trainingSession.ts'
import BasesIntro from './BasesIntro.vue'
import BasesSummary from './BasesSummary.vue'
import ExerciseCard from './ExerciseCard.vue'
import { useExerciseMarks } from './exerciseMarks.ts'
import SessionSummary from './SessionSummary.vue'
import { useExerciseIndexSource, useTrainingStore } from './trainingDependencies.ts'

const DIFFICULTIES = [1, 2, 3, 4, 5]

onBeforeUnmount(() => setPageTitle())

const repository = useContentRepository()
const source = useExerciseIndexSource()
const guideSource = useReadingGuideSource()
const route = useRoute()
const router = useRouter()
const store = useTrainingStore()
const { marks, today, mark } = useExerciseMarks()

const status = ref<'loading' | 'ready' | 'error' | 'updated'>('loading')
const catalog = shallowRef<CatalogDocument>()
const exercises = shallowRef<readonly PublishedExercise[]>([])
const byId = computed(() => new Map(exercises.value.map((exercise) => [exercise.id, exercise])))

const session = shallowRef<TrainingSession>()
function keep(next: TrainingSession | undefined) {
  session.value = next
  store.saveSession(next)
}

/** The course the address asks to check the bases of, if any. */
const askedCourseId = computed(() => {
  const asked = route.query[BASES_QUERY]
  return typeof asked === 'string' ? asked : undefined
})
const guide = shallowRef<ReadingGuideDocument>()

async function load() {
  status.value = 'loading'
  try {
    if (source === undefined) throw new Error('No list of exercises provided')
    const [read, index] = await Promise.all([repository.loadCatalog(), source.loadExerciseIndex()])
    if (
      read.schemaVersion !== CONTENT_SCHEMA_VERSION ||
      index.schemaVersion !== EXERCISE_INDEX_VERSION
    ) {
      status.value = 'updated'
      return
    }
    const kept = store.loadSession()
    if (askedCourseId.value !== undefined || kept?.basesFor !== undefined) {
      if (guideSource === undefined) throw new Error('No reading guide provided')
      guide.value = await guideSource.loadReadingGuide()
    }
    catalog.value = read
    exercises.value = publishedExercises(read, index)
    if (kept) {
      const still = keepPublished(kept, (id) => byId.value.has(id))
      keep(still.exerciseIds.length > 0 ? still : undefined)
      // The result of a test is seen again from its course; here, the visitor wants a session.
      const over = currentExercise(still) === undefined
      if (over && still.basesFor !== undefined && askedCourseId.value === undefined) {
        session.value = undefined
      }
    }
    // A usual year without exercises would show an empty choice.
    if (!grades.value.some(({ id }) => id === gradeId.value)) gradeId.value = null
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
}

/** The usual year is proposed; choosing another one here does not replace it. */
const gradeId = ref<string | null>(useVisitorGrade().gradeId.value)
const subjectId = ref<string | null>(null)
const difficulty = ref<number | null>(null)
const choice = computed<TrainingChoice>(() => ({
  gradeId: gradeId.value,
  subjectId: subjectId.value,
  difficulty: difficulty.value,
}))
const matching = computed(() => matchingExercises(exercises.value, choice.value))
const anyDifficulty = computed(
  () => matchingExercises(exercises.value, { ...choice.value, difficulty: null }).length,
)

const grades = computed(() => {
  const used = new Set(exercises.value.map((exercise) => exercise.gradeId))
  return (catalog.value?.grades ?? []).filter(({ id }) => used.has(id))
})
/** Subjects that have exercises for the year chosen. */
const subjects = computed(() => {
  const used = new Set(
    matchingExercises(exercises.value, {
      gradeId: gradeId.value,
      subjectId: null,
      difficulty: null,
    }).map((exercise) => exercise.subjectId),
  )
  return (catalog.value?.subjects ?? []).filter(({ id }) => used.has(id))
})
function changeGrade() {
  if (!subjects.value.some(({ id }) => id === subjectId.value)) subjectId.value = null
}

/** The session to show: another one waits while the bases of a course are asked. */
const shown = computed(() =>
  askedCourse.value && session.value?.basesFor !== askedCourse.value.id ? undefined : session.value,
)
const courseTitles = computed(
  () =>
    new Map(
      (catalog.value?.subjects ?? []).flatMap((subject) =>
        subject.chapters.flatMap((chapter) =>
          chapter.courses.map(({ id, title }) => [id, title] as const),
        ),
      ),
    ),
)
const namedCourse = (id: string | undefined) => {
  const title = id === undefined ? undefined : courseTitles.value.get(id)
  return id === undefined || title === undefined ? undefined : { id, title }
}
/** None for an address with a course the site does not publish: an ordinary session is offered. */
const askedCourse = computed(() => namedCourse(askedCourseId.value))
/** The course whose bases are being checked. */
const tested = computed(() => askedCourse.value ?? namedCourse(shown.value?.basesFor))
watchEffect(() => setPageTitle(tested.value ? 'Ai-je les bases ?' : "S'entraîner"))

function drawBases(courseId: string, done: readonly string[] = []) {
  const before = guide.value?.courses[courseId]?.prerequisites ?? []
  const others = before.filter((id) => id !== courseId)
  return drawBasesTest(exercisesByCourse(exercises.value, others), Math.random, done)
}
/** Drawn before the start, to announce the courses the exercises come from. */
const announced = computed(() =>
  askedCourse.value && !shown.value
    ? drawBases(askedCourse.value.id).flatMap((id) => byId.value.get(id) ?? [])
    : [],
)
const underWay = computed(
  () => session.value !== undefined && currentExercise(session.value) !== undefined,
)

const current = computed(() => {
  const id = shown.value && currentExercise(shown.value)
  return id === undefined ? undefined : byId.value.get(id)
})

const page = ref<HTMLElement | null>(null)
/** Each step starts at the top of the page, with its title read out. */
async function showStep() {
  await nextTick()
  window.scrollTo({ top: 0 })
  page.value?.querySelector<HTMLElement>('h2[tabindex]')?.focus({ preventScroll: true })
}

function start(exerciseIds: readonly string[], basesFor?: string) {
  keep(startSession(exerciseIds, basesFor))
  void showStep()
}
function draw() {
  start(
    drawExercises(
      matching.value.map(({ id }) => id),
      Math.random,
    ),
  )
}
/** Exercises to do today (use case R3), the most overdue first. */
const due = computed(() =>
  dueExercises(marks.value, today.value).filter((id) => byId.value.has(id)),
)
function remind() {
  start(due.value.slice(0, SESSION_SIZE))
}
function answer(outcome: Outcome) {
  if (!shown.value || !current.value) return
  if (outcome !== 'skipped') mark(current.value.id, outcome)
  keep(answerExercise(shown.value, outcome))
  void showStep()
}
/** Kept at each word, so it is still there after reading the course. */
function write(draft: string) {
  if (shown.value) keep(writeDraft(shown.value, draft))
}
function close() {
  const checked = tested.value
  keep(undefined)
  if (checked) {
    void router.push(`${COURSE_ROUTE}/${checked.id}`)
    return
  }
  void showStep()
}

watch(askedCourseId, load, { immediate: true })
</script>

<template>
  <main ref="page" class="training-page">
    <p class="command">
      <span class="prompt" aria-hidden="true">$ cd </span
      ><RouterLink :to="REVIEW_ROUTE">~/reviser</RouterLink>
    </p>
    <h1 class="aurora-title">{{ tested ? 'Ai-je les bases ?' : "S'entraîner" }}</h1>
    <p v-if="tested">
      Avant de lire
      <RouterLink :to="`${COURSE_ROUTE}/${tested.id}`">{{ tested.title }}</RouterLink>
    </p>

    <p v-if="status === 'loading'" aria-live="polite">Chargement des exercices…</p>

    <ErrorNotice
      v-else-if="status === 'updated'"
      kind="updated"
      heading="h2"
      title="Site mis à jour"
      message="Le site a été mis à jour : recharge la page."
    />

    <ErrorNotice
      v-else-if="status === 'error'"
      kind="network"
      heading="h2"
      title="Il faut le réseau"
      message="Les exercices n'ont pas pu être chargés. Vérifie ta connexion puis réessaie. Pour t'entraîner sans réseau, garde d'abord tous les cours depuis la page Réviser."
      @retry="load"
    />

    <template v-else-if="shown && current">
      <div class="session-head">
        <p class="training-meta" role="status">
          Exercice {{ shown.outcomes.length + 1 }} sur {{ shown.exerciseIds.length }}
        </p>
        <button type="button" class="training-button quiet" @click="close">Arrêter</button>
      </div>
      <!-- Keyed by its place too: the same exercise can start a new session. -->
      <ExerciseCard
        :key="`${shown.outcomes.length} ${current.id}`"
        :exercise="current"
        :draft="shown.draft ?? ''"
        @write="write"
        @answer="answer"
      />
    </template>

    <BasesSummary
      v-else-if="shown && tested"
      :session="shown"
      :course-id="tested.id"
      :exercises="byId"
      @again="start(drawBases(tested.id, shown.exerciseIds), tested.id)"
    />

    <BasesIntro
      v-else-if="askedCourse"
      :course-id="askedCourse.id"
      :exercises="announced"
      :replaces="underWay"
      @start="
        start(
          announced.map(({ id }) => id),
          askedCourse.id,
        )
      "
    />

    <SessionSummary
      v-else-if="shown"
      :session="shown"
      :exercises="byId"
      :marks="marks"
      :today="today"
      :due="due.length"
      @remind="remind"
      @again="(ids) => start(ids)"
      @another="close"
    />

    <form v-else class="training-choice" @submit.prevent="draw">
      <p>
        Des exercices tirés des cours, un par un. Cherche sur une feuille ou dans la page, compare
        avec la solution, puis note-toi.
      </p>
      <div class="choices">
        <label
          >Classe
          <select v-model="gradeId" name="classe" @change="changeGrade">
            <option :value="null">Toutes</option>
            <option v-for="grade in grades" :key="grade.id" :value="grade.id">
              {{ grade.name }}
            </option>
          </select></label
        >
        <label
          >Matière
          <select v-model="subjectId" name="matiere">
            <option :value="null">Toutes</option>
            <option v-for="subject in subjects" :key="subject.id" :value="subject.id">
              {{ subject.name }}
            </option>
          </select></label
        >
        <label
          >Difficulté
          <select v-model="difficulty" name="difficulte">
            <option :value="null">Toutes</option>
            <option v-for="value in DIFFICULTIES" :key="value" :value="value">
              {{ value }} sur 5
            </option>
          </select></label
        >
      </div>
      <p role="status" class="count">
        <template v-if="matching.length === 0">Aucun exercice ne correspond.</template>
        <template v-else-if="matching.length === 1">1 exercice correspond.</template>
        <template v-else
          >{{ matching.length.toLocaleString('fr-FR') }} exercices correspondent.</template
        >
      </p>
      <p class="training-actions">
        <button v-if="matching.length > 0" type="submit" class="training-button main">
          Commencer
        </button>
        <button
          v-else-if="difficulty !== null && anyDifficulty > 0"
          type="button"
          class="training-button main"
          @click="difficulty = null"
        >
          Prendre toutes les difficultés ({{ anyDifficulty }})
        </button>
      </p>
    </form>
  </main>
</template>

<style scoped src="./training.css"></style>
<style scoped>
.training-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

.command {
  margin: 0;
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.command a {
  color: var(--color-muted);
}

.prompt {
  color: var(--color-green);
}

.session-head {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
}

.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.75rem;
}

.choices label {
  display: grid;
  gap: 0.25rem;
}

.choices select {
  min-height: 2.75rem;
  min-width: 0;
  width: 100%;
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}
</style>
