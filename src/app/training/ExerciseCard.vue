<script setup lang="ts">
/**
 * One exercise of a session (use cases E2 and E3): its statement alone, then
 * its solution once asked, and the visitor's own mark. The visitor may write
 * an answer: nothing corrects it, it stays above the solution to compare. The text is the one of
 * the course, with the same tools (formulas, drawings, Python).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { courseRouteOfClick, prepareCourseHtml } from '../../catalog/ui/courseHtml.ts'
import { enhanceCourseText } from '../../catalog/ui/courseText.ts'
import { fitWideFormulas, refitWhenFontsLoad } from '../../catalog/ui/mathBlocks.ts'
import { addDetailButtons, showDetail, useDetailRank } from '../../reading/ui/calculationDetail.ts'
import ErrorNotice from '../errors/ErrorNotice.vue'
import type { PublishedExercise } from '../../exercises/application/exerciseIndex.ts'
import { readExercise } from '../../exercises/domain/exerciseText.ts'
import type { Outcome } from '../../exercises/domain/trainingSession.ts'

const props = defineProps<{ exercise: PublishedExercise; draft: string }>()
const emit = defineEmits<{ answer: [outcome: Outcome]; write: [draft: string] }>()
const written = computed({ get: () => props.draft, set: (draft) => emit('write', draft) })

const SITE_BASE = import.meta.env.BASE_URL
const repository = useContentRepository()
const router = useRouter()

type CardState =
  | { readonly status: 'loading' | 'error' | 'gone' }
  | { readonly status: 'ready'; readonly statement: string; readonly solution: string }
const state = ref<CardState>({ status: 'loading' })
const solutionShown = ref(false)

async function load() {
  state.value = { status: 'loading' }
  try {
    const { html } = await repository.loadCourse(props.exercise.contentPath)
    const text = readExercise(html, props.exercise.anchor)
    state.value = text
      ? {
          status: 'ready',
          statement: prepareCourseHtml(text.statement, SITE_BASE),
          solution: prepareCourseHtml(text.solution, SITE_BASE),
        }
      : { status: 'gone' }
  } catch {
    state.value = { status: 'error' }
  }
}
void load()

const text = ref<HTMLElement | null>(null)
const solutionTitle = ref<HTMLElement | null>(null)
const { rank: detailRank } = useDetailRank()
function enhance() {
  if (!text.value) return
  enhanceCourseText(text.value, { siteBase: SITE_BASE, courseId: () => props.exercise.courseId })
  addDetailButtons(text.value)
  showDetail(text.value, detailRank.value)
}
watch([state, solutionShown, detailRank], enhance, { flush: 'post' })

/** A keyboard or screen reader goes on from the solution, not from the button that is gone. */
async function showSolution() {
  solutionShown.value = true
  await nextTick()
  solutionTitle.value?.focus({ preventScroll: true })
}

const refit = () => text.value && fitWideFormulas(text.value)
let stopRefitting = () => {}
onMounted(() => {
  window.addEventListener('resize', refit)
  stopRefitting = refitWhenFontsLoad(refit)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', refit)
  stopRefitting()
})

function followCourseLink(event: MouseEvent) {
  const target = courseRouteOfClick(event, SITE_BASE)
  if (target === undefined) return
  event.preventDefault()
  void router.push(target)
}
</script>

<template>
  <section class="exercise" aria-labelledby="exercise-name">
    <h2 id="exercise-name" tabindex="-1">{{ exercise.name }}</h2>
    <p class="training-meta">
      <template v-if="exercise.difficulty !== null"
        >Difficulté : {{ exercise.difficulty }}/5 ·
      </template>
      <RouterLink :to="`${COURSE_ROUTE}/${exercise.id}`"
        >Relire le cours : {{ exercise.courseTitle }}</RouterLink
      >
    </p>

    <p v-if="state.status === 'loading'" class="loading" aria-live="polite">
      Chargement de l'exercice…
    </p>

    <template v-else-if="state.status === 'ready'">
      <!-- Built from Markdown with raw HTML disabled (html: false): no author HTML gets here. -->
      <div ref="text" class="course-content" @click="followCourseLink">
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div v-html="state.statement"></div>
        <div v-if="!solutionShown" class="my-answer">
          <label for="my-answer">Cherche sur une feuille ou écris ta réponse ici</label>
          <textarea
            id="my-answer"
            v-model="written"
            rows="3"
            aria-describedby="my-answer-hint"
          ></textarea>
          <p id="my-answer-hint" class="hint">
            Facultatif et non corrigé : tu compares avec la solution, puis tu te notes.
          </p>
        </div>
        <template v-else>
          <template v-if="draft.trim() !== ''">
            <h3>Ma réponse</h3>
            <p class="written">{{ draft }}</p>
          </template>
          <h3 ref="solutionTitle" class="solution-title" tabindex="-1">Solution</h3>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div v-html="state.solution"></div>
        </template>
      </div>

      <p v-if="!solutionShown" class="training-actions">
        <button type="button" class="training-button main" @click="showSolution">
          Voir la solution
        </button>
        <button type="button" class="training-button quiet" @click="emit('answer', 'skipped')">
          Passer
        </button>
      </p>
      <div v-else class="training-actions" role="group" aria-label="Alors, cet exercice ?">
        <button type="button" class="training-button passed" @click="emit('answer', 'passed')">
          <span aria-hidden="true">✓&nbsp;</span>Réussi
        </button>
        <button type="button" class="training-button again" @click="emit('answer', 'again')">
          <span aria-hidden="true">↻&nbsp;</span>À revoir
        </button>
        <button type="button" class="training-button quiet" @click="emit('answer', 'skipped')">
          Passer
        </button>
      </div>
    </template>

    <template v-else>
      <ErrorNotice
        v-if="state.status === 'error'"
        kind="network"
        heading="h3"
        title="Exercice indisponible"
        message="Son cours n'est pas gardé sur cet appareil : il faut le réseau pour l'ouvrir. Vérifie ta connexion puis réessaie, ou passe à l'exercice suivant."
        @retry="load"
      />
      <p v-else>Cet exercice n'est plus dans son cours.</p>
      <p class="training-actions">
        <button type="button" class="training-button" @click="emit('answer', 'skipped')">
          Passer
        </button>
      </p>
    </template>
  </section>
</template>

<style scoped src="../../catalog/ui/courseContent.css"></style>
<style scoped src="./training.css"></style>
<style scoped>
.exercise h2 {
  margin: 0.5rem 0 0.25rem;
  line-height: 1.3;
}

.exercise h2:focus,
.solution-title:focus {
  outline: none;
}

.my-answer {
  display: grid;
  gap: 0.4rem;
  margin-top: 1.5rem;
}

.my-answer label {
  font-weight: 600;
}

.my-answer textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 6rem;
  max-height: 24rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  resize: vertical;
  field-sizing: content;
}

.my-answer textarea:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.my-answer .hint {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.85rem;
}

.written {
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.solution-title {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px dashed var(--color-border);
  color: var(--color-violet);
}
</style>
