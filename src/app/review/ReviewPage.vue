<script setup lang="ts">
/**
 * « Réviser » (3, integration C chosen on 2026-12-04): the overall reading
 * progress of the visitor, kept in this browser only. The course to take up
 * again, the exercises to do again, the favorite courses, how many courses of each subject are read, the courses started and
 * those read, and a way to forget it all (asked twice, without a dialog).
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { browseCatalog, type BrowseCatalogResult } from '../../catalog/application/browseCatalog.ts'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import ErrorNotice from '../errors/ErrorNotice.vue'
import ResumeCard from '../progress/ResumeCard.vue'
import { courseState } from '../progress/readingProgress.ts'
import { useReadingProgress } from '../progress/useReadingProgress.ts'
import { keepAllCourses, offlineReady, useInstall } from '../offline/offline.ts'
import { printingAllowed } from '../printing/printingLock.ts'
import ExercisesToRevise from '../training/ExercisesToRevise.vue'
import { useTrainingStore } from '../training/trainingDependencies.ts'
import FavoriteList from '../../favorites/ui/FavoriteList.vue'

/** No word about printing when the site is published with printing off. */
const canPrint = printingAllowed()

setPageTitle('Réviser')
onBeforeUnmount(() => setPageTitle())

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

const reading = useReadingProgress()

interface CourseLine {
  readonly id: string
  readonly title: string
  readonly percent: number
  readonly visitedAt: string
}

const summary = computed(() => {
  if (state.value.status !== 'found') return null
  const progress = reading.progress.value
  const subjects: { id: string; name: string; read: number; total: number }[] = []
  const started: CourseLine[] = []
  const read: CourseLine[] = []
  for (const subject of state.value.catalog.subjects) {
    let readCount = 0
    let total = 0
    for (const chapter of subject.chapters) {
      for (const course of chapter.courses) {
        total++
        const saved = progress.courses[course.id]
        if (!saved) continue
        const line = { id: course.id, title: course.title, ...saved }
        if (courseState(progress, course.id) === 'read') {
          readCount++
          read.push(line)
        } else started.push(line)
      }
    }
    if (total > 0) subjects.push({ id: subject.id, name: subject.name, read: readCount, total })
  }
  const latestFirst = (a: CourseLine, b: CourseLine) => b.visitedAt.localeCompare(a.visitedAt)
  return { subjects, started: started.sort(latestFirst), read: read.sort(latestFirst) }
})

const nothingYet = computed(
  () => summary.value !== null && summary.value.started.length + summary.value.read.length === 0,
)

/** « Hors ligne » (point 5): every course kept on this device, and the site installed. */
const { canInstall, installed, install } = useInstall()
const keeping = ref<'idle' | 'busy' | 'done' | 'failed'>('idle')
const keptFiles = ref(0)
async function keepAll() {
  if (state.value.status !== 'found') return
  keeping.value = 'busy'
  try {
    keptFiles.value = await keepAllCourses(state.value.catalog, import.meta.env.BASE_URL)
    keeping.value = 'done'
  } catch {
    keeping.value = 'failed'
  }
}

/** Marks of the exercises: forgotten with the rest (use case E5). */
const training = useTrainingStore()
const marked = ref(Object.keys(training.loadMarks()).length > 0)
const nothingToForget = computed(() => nothingYet.value && !marked.value)

/** « Effacer ma progression » asks once more before forgetting. */
const confirming = ref(false)
function forget() {
  reading.forget()
  training.forget()
  marked.value = false
  confirming.value = false
}
</script>

<template>
  <main class="review-page">
    <p class="command" aria-hidden="true"><span class="prompt">$ cd</span> ~/reviser</p>
    <h1 class="aurora-title">Réviser</h1>

    <p v-if="state.status === 'loading'" aria-live="polite">Chargement des cours…</p>

    <template v-else-if="state.status === 'found' && summary">
      <ResumeCard :catalog="state.catalog" />
      <p v-if="nothingYet" class="empty">
        Ouvre un cours : ta progression s'affichera ici, cours par cours.
      </p>

      <div class="review-grid">
        <ExercisesToRevise :key="String(marked)" :catalog="state.catalog" />

        <FavoriteList :catalog="state.catalog" variant="review" />

        <section class="review-card" aria-labelledby="review-progress">
          <h2 id="review-progress" class="section-mark">Progression</h2>
          <ul>
            <li v-for="subject in summary.subjects" :key="subject.id">
              <span class="line">
                <span>{{ subject.name }}</span>
                <span class="meta">{{ subject.read }} / {{ subject.total }} cours lus</span>
              </span>
              <span class="meter" aria-hidden="true"
                ><i :style="{ '--reading': subject.read / subject.total }"></i
              ></span>
            </li>
          </ul>
        </section>

        <section v-if="summary.started.length" class="review-card" aria-labelledby="review-started">
          <h2 id="review-started" class="section-mark">En cours</h2>
          <ul>
            <li v-for="course in summary.started" :key="course.id" class="line">
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`" class="course-link"
                ><span class="mark started" aria-hidden="true">◐</span
                >{{ course.title }}</RouterLink
              >
              <span class="meta">{{ course.percent }} %</span>
            </li>
          </ul>
        </section>

        <section v-if="summary.read.length" class="review-card" aria-labelledby="review-read">
          <h2 id="review-read" class="section-mark">Lus</h2>
          <ul>
            <li v-for="course in summary.read" :key="course.id">
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`" class="course-link"
                ><span class="mark read" aria-hidden="true">✓</span>{{ course.title }}</RouterLink
              >
            </li>
          </ul>
        </section>

        <section class="review-card" aria-labelledby="review-offline">
          <h2 id="review-offline" class="section-mark">Hors ligne</h2>
          <p v-if="offlineReady" class="note">
            Chaque cours ouvert reste lisible sans connexion sur cet appareil.
          </p>
          <p v-else class="note">
            Ce navigateur ne garde pas le site hors ligne : les cours restent lisibles en ligne.
          </p>
          <p v-if="offlineReady" class="actions">
            <button
              type="button"
              class="review-button"
              :disabled="keeping === 'busy'"
              @click="keepAll"
            >
              <span aria-hidden="true">⤓ </span>Garder tous les cours
            </button>
            <span role="status" class="meta">{{
              keeping === 'busy'
                ? 'Téléchargement…'
                : keeping === 'done'
                  ? `✓ ${keptFiles} fichiers gardés`
                  : keeping === 'failed'
                    ? 'Échec : vérifie ta connexion'
                    : ''
            }}</span>
          </p>
          <p class="actions">
            <button v-if="canInstall" type="button" class="review-button" @click="install">
              <span aria-hidden="true">⊕ </span>Installer le site
            </button>
            <span v-else-if="installed" class="meta">✓ Site installé</span>
            <span v-else class="note small"
              >Pour l'installer : menu du navigateur, « Installer » ou « Sur l'écran d'accueil
              ».</span
            >
          </p>
        </section>

        <section v-if="canPrint" class="review-card" aria-labelledby="review-print">
          <h2 id="review-print" class="section-mark">Imprimer</h2>
          <p class="note">
            Chaque cours a son bouton « Imprimer / PDF » sous le titre : une version propre, sans
            menu ni boutons, avec les adresses des liens écrites en entier. Choisis « Enregistrer au
            format PDF » pour le garder en fichier.
          </p>
        </section>

        <section class="review-card" aria-labelledby="review-kept">
          <h2 id="review-kept" class="section-mark">Ma progression</h2>
          <p class="note">
            Gardée dans ce navigateur seulement : rien n'est envoyé, aucun compte. Un autre
            navigateur ou appareil a sa propre progression.
          </p>
          <p v-if="!nothingToForget" class="forget">
            <button
              v-if="!confirming"
              type="button"
              class="review-button"
              @click="confirming = true"
            >
              Effacer ma progression
            </button>
            <template v-else>
              <span role="status">Tout effacer ?</span>
              <button type="button" class="review-button danger" @click="forget">
                Oui, effacer
              </button>
              <button type="button" class="review-button" @click="confirming = false">
                Annuler
              </button>
            </template>
          </p>
        </section>
      </div>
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
.review-page {
  max-width: 60rem;
  margin: 0 auto;
  padding: 1rem;
}

.command {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.prompt {
  color: var(--color-green);
}

.empty {
  color: var(--color-muted);
}

.review-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.review-card {
  padding: 1rem 1.2rem;
  border: 1px solid var(--color-border);
  border-radius: 0.9rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.review-card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.review-card ul {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  font-size: 0.92rem;
  list-style: none;
}

.line {
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  align-items: baseline;
}

.meta {
  flex: none;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.78rem;
}

.meter {
  display: block;
  height: 6px;
  margin-top: 0.35rem;
  overflow: hidden;
  border-radius: 3px;
  background: var(--color-border);
}

.meter i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
  transform: scaleX(var(--reading, 0));
  transform-origin: left;
}

.course-link {
  display: block;
  /* The mark hangs in the margin: a title on two lines stays aligned. */
  padding-left: 1.2rem;
  color: var(--color-text);
  text-decoration: none;
}

.course-link:hover {
  color: var(--color-accent);
}

.mark {
  display: inline-block;
  width: 1.2rem;
  margin-left: -1.2rem;
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.mark.read {
  color: var(--color-green);
}

.mark.started {
  color: var(--color-yellow);
}

.note {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin: 0.9rem 0 0;
}

.small {
  font-size: 0.82rem;
}

.review-button:disabled {
  opacity: 0.6;
  cursor: progress;
}

.forget {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin: 0.9rem 0 0;
}

.review-button {
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  color: var(--color-text);
  font: 500 0.8rem var(--font-code);
  cursor: pointer;
}

.review-button:hover {
  border-color: var(--color-accent);
}

.review-button.danger {
  border-color: var(--color-pink);
  color: var(--color-pink);
}
</style>
