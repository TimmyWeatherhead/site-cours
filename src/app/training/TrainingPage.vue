<script setup lang="ts">
/**
 * « S'entraîner » (use cases E1 to E6 validated by Timmy on 2026-12-26): the
 * visitor chooses a school year, a subject and a difficulty, does up to five
 * exercises drawn from the courses, then reads a summary. The session stays
 * in the tab, so it goes on after reading a course.
 */
import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import {
  CONTENT_SCHEMA_VERSION,
  type CatalogDocument,
} from '../../catalog/application/contentDocuments.ts'
import { REVIEW_ROUTE } from '../../catalog/application/contentPaths.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { useVisitorGrade } from '../../catalog/ui/visitorGrade.ts'
import ErrorNotice from '../errors/ErrorNotice.vue'
import {
  EXERCISE_INDEX_VERSION,
  matchingExercises,
  publishedExercises,
  type PublishedExercise,
  type TrainingChoice,
} from '../../exercises/application/exerciseIndex.ts'
import { dueExercises } from '../../exercises/domain/exerciseMarks.ts'
import {
  answerExercise,
  currentExercise,
  drawExercises,
  keepPublished,
  SESSION_SIZE,
  startSession,
  type Outcome,
  type TrainingSession,
} from '../../exercises/domain/trainingSession.ts'
import ExerciseCard from './ExerciseCard.vue'
import { useExerciseMarks } from './exerciseMarks.ts'
import SessionSummary from './SessionSummary.vue'
import { useExerciseIndexSource, useTrainingStore } from './trainingDependencies.ts'

const DIFFICULTIES = [1, 2, 3, 4, 5]

setPageTitle("S'entraîner")
onBeforeUnmount(() => setPageTitle())

const repository = useContentRepository()
const source = useExerciseIndexSource()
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
    catalog.value = read
    exercises.value = publishedExercises(read, index)
    const kept = store.loadSession()
    if (kept) {
      const still = keepPublished(kept, (id) => byId.value.has(id))
      keep(still.exerciseIds.length > 0 ? still : undefined)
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

const current = computed(() => {
  const id = session.value && currentExercise(session.value)
  return id === undefined ? undefined : byId.value.get(id)
})

const page = ref<HTMLElement | null>(null)
/** Each step starts at the top of the page, with its title read out. */
async function showStep() {
  await nextTick()
  window.scrollTo({ top: 0 })
  page.value?.querySelector<HTMLElement>('h2[tabindex]')?.focus({ preventScroll: true })
}

function start(exerciseIds: readonly string[]) {
  keep(startSession(exerciseIds))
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
  if (!session.value || !current.value) return
  if (outcome !== 'skipped') mark(current.value.id, outcome)
  keep(answerExercise(session.value, outcome))
  void showStep()
}
function close() {
  keep(undefined)
  void showStep()
}

void load()
</script>

<template>
  <main ref="page" class="training-page">
    <p class="command">
      <span class="prompt" aria-hidden="true">$ cd </span
      ><RouterLink :to="REVIEW_ROUTE">~/reviser</RouterLink>
    </p>
    <h1 class="aurora-title">S'entraîner</h1>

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

    <template v-else-if="session && current">
      <div class="session-head">
        <p class="training-meta" role="status">
          Exercice {{ session.outcomes.length + 1 }} sur {{ session.exerciseIds.length }}
        </p>
        <button type="button" class="training-button quiet" @click="close">Arrêter</button>
      </div>
      <!-- Keyed by its place too: the same exercise can start a new session. -->
      <ExerciseCard
        :key="`${session.outcomes.length} ${current.id}`"
        :exercise="current"
        @answer="answer"
      />
    </template>

    <SessionSummary
      v-else-if="session"
      :session="session"
      :exercises="byId"
      :marks="marks"
      :today="today"
      :due="due.length"
      @remind="remind"
      @again="start"
      @another="close"
    />

    <form v-else class="training-choice" @submit.prevent="draw">
      <p>Des exercices tirés des cours, un par un. Cherche, regarde la solution, puis note-toi.</p>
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
