<script setup lang="ts">
/**
 * « Projet industriel »: every document of an industrial project, from the
 * need to the end of the warranty. Written for a phone first: the visitor
 * says which project they have, then opens the phases one after the other
 * and ticks what is done. A wide screen adds the table « qui écrit quoi ».
 */
import { computed, inject, onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import {
  actorRows,
  documentSheet,
  projectView,
  type DocumentLine,
  type PhaseView,
} from '../application/projectView.ts'
import type { DocumentMap, DocumentRole, ProjectSize } from '../domain/documentMap.ts'
import {
  clearDone,
  documentsDone,
  EMPTY_PROJECT_PROGRESS,
  GENERAL_PROJECT,
  toggleDone,
} from '../domain/projectProgress.ts'
import ActorTable from './ActorTable.vue'
import DocumentSheet from './DocumentSheet.vue'
import { groupColour } from './groupColours.ts'
import { addressOfChoices, choicesFromAddress, type ProjectAddress } from './projectAddress.ts'
import { projectMapSourceKey, projectProgressStoreKey } from './projectMapDependencies.ts'

const PAGE_TITLE = 'Projet industriel'
/** From this width the table fits, and is shown first. */
const WIDE_SCREEN = '(min-width: 64rem)'
const SIZES: readonly { readonly id: ProjectSize; readonly name: string }[] = [
  { id: 'small', name: 'Petit : l’essentiel' },
  { id: 'medium', name: 'Moyen' },
  { id: 'large', name: 'Grand' },
]
const ROLES: Readonly<Record<DocumentRole, string>> = {
  author: 'écrit',
  approver: 'valide',
  contributor: 'aide',
  recipient: 'reçoit',
}

const source = inject(projectMapSourceKey)
const store = inject(projectProgressStoreKey, undefined)
const repository = useContentRepository()
const route = useRoute()
const router = useRouter()

const map = shallowRef<DocumentMap>()
const failed = ref(false)
const courseTitles = shallowRef<ReadonlyMap<string, string>>(new Map())
const words = ref('')
const wideAtStart = window.matchMedia?.(WIDE_SCREEN).matches === true
const layout = ref<'list' | 'table'>(wideAtStart ? 'table' : 'list')
const progress = shallowRef(store?.load() ?? EMPTY_PROJECT_PROGRESS)
const askingToClear = ref(false)

setPageTitle(PAGE_TITLE)
onMounted(() => {
  void load()
  void loadCourseTitles()
})

async function load() {
  failed.value = false
  try {
    if (!source) throw new Error('No project map provided')
    map.value = await source.loadProjectMap()
    openFirstPhase()
  } catch {
    failed.value = true
  }
}

/** Without the catalog the page still works; only the links to the courses are missing. */
async function loadCourseTitles() {
  try {
    const catalog = await repository.loadCatalog()
    courseTitles.value = new Map(
      catalog.subjects.flatMap((subject) =>
        subject.chapters.flatMap((chapter) =>
          chapter.courses.map((course) => [course.id, course.title] as const),
        ),
      ),
    )
  } catch {
    courseTitles.value = new Map()
  }
}

const choices = computed<ProjectAddress>(() =>
  map.value ? choicesFromAddress(route.query, map.value) : {},
)
const view = computed(
  () => map.value && projectView(map.value, { ...choices.value, words: words.value }),
)
const rows = computed(() => (map.value && view.value ? actorRows(map.value, view.value) : []))
const actors = computed(() => new Map(map.value?.actors.map((actor) => [actor.id, actor])))
const actorName = (id: string) => actors.value.get(id)?.name ?? id
const colourOf = (line: DocumentLine) => groupColour(actors.value.get(line.document.author)?.group)

const filterCount = computed(
  () =>
    [choices.value.actor, choices.value.size, choices.value.decisiveOnly].filter(Boolean).length,
)
const filtering = computed(
  () =>
    choices.value.actor !== undefined ||
    choices.value.decisiveOnly === true ||
    words.value.trim() !== '',
)

function choose(change: Partial<Record<keyof ProjectAddress, string | boolean | undefined>>) {
  const next = { ...choices.value, ...change } as ProjectAddress
  return router.replace({ query: addressOfChoices(next) })
}
async function chooseType(type: string) {
  askingToClear.value = false
  await choose({ type })
  openFirstPhase()
}
function clearFilters() {
  words.value = ''
  void choose({ actor: undefined, size: undefined, decisiveOnly: undefined })
}

// --- what is done
const project = computed(() => choices.value.type ?? GENERAL_PROJECT)
const done = computed(() => new Set(documentsDone(progress.value, project.value)))
const countDone = (lines: readonly DocumentLine[]) =>
  lines.filter((line) => done.value.has(line.document.id)).length
const totalDone = computed(() => countDone(view.value?.lines ?? []))

function tick(id: string) {
  progress.value = toggleDone(progress.value, project.value, id)
  store?.save(progress.value)
}
function clearTicks() {
  progress.value = clearDone(progress.value, project.value)
  store?.save(progress.value)
  askingToClear.value = false
}

// --- phases, folded so that a phone shows them all at a glance
const openPhases = ref<ReadonlySet<string>>(new Set())
const allOpen = computed(
  () => view.value?.phases.every((phase) => openPhases.value.has(phase.id)) === true,
)
const isOpen = (phase: PhaseView) => filtering.value || openPhases.value.has(phase.id)

/** The first phase that still has something to do. */
function openFirstPhase() {
  const phases = view.value?.phases ?? []
  const current = phases.find((phase) => countDone(phase.all) < phase.all.length) ?? phases[0]
  openPhases.value = new Set(current ? [current.id] : [])
}
function togglePhase(id: string) {
  const next = new Set(openPhases.value)
  if (!next.delete(id)) next.add(id)
  openPhases.value = next
}
function toggleAll() {
  openPhases.value = new Set(allOpen.value ? [] : view.value?.phases.map((phase) => phase.id))
}

// --- the sheet of a document; « back » closes the one opened from this page
let openedHere = false
const sheet = computed(() =>
  view.value && choices.value.document
    ? documentSheet(view.value, choices.value.document)
    : undefined,
)
const sheetPhase = computed(
  () => view.value?.phases.find((phase) => phase.id === sheet.value?.line.document.phase)?.name,
)
function openDocument(id: string) {
  const query = addressOfChoices({ ...choices.value, document: id })
  if (sheet.value) return router.replace({ query })
  openedHere = true
  return router.push({ query })
}
function closeDocument() {
  if (openedHere) router.back()
  else void choose({ document: undefined })
  openedHere = false
}
</script>

<template>
  <main class="project-page">
    <p class="command" aria-hidden="true"><span class="prompt">$ cd</span> ~/projet-industriel</p>
    <h1 class="aurora-title">Projet industriel</h1>
    <p class="intro">
      Du besoin à la fin de la garantie : quels documents il faut, qui les écrit et dans quel ordre.
    </p>

    <ErrorNotice
      v-if="failed"
      kind="network"
      title="Chargement impossible"
      message="La carte n'a pas pu être chargée. Vérifie ta connexion puis réessaie."
      @retry="load"
    />
    <p v-else-if="!map || !view" aria-live="polite">Chargement de la carte…</p>

    <template v-else>
      <label class="field type-field">
        <span class="field-name">Quel est ton projet ?</span>
        <select
          :value="choices.type ?? ''"
          @change="chooseType(($event.target as HTMLSelectElement).value)"
        >
          <option value="">{{ map.general.name }}</option>
          <optgroup v-for="domain in map.domains" :key="domain.id" :label="domain.name">
            <option v-for="type in domain.types" :key="type.id" :value="type.id">
              {{ type.name }}
            </option>
          </optgroup>
        </select>
      </label>

      <section class="project-card" aria-label="Ton projet">
        <p class="scope">{{ view.scope.scope }}</p>
        <p v-if="view.type" class="watch"><strong>À surveiller.</strong> {{ view.type.watch }}</p>
        <div class="done-line">
          <span aria-live="polite"
            ><strong>{{ totalDone }}</strong> fait{{ totalDone > 1 ? 's' : '' }} sur
            {{ view.lines.length }} documents</span
          >
          <template v-if="totalDone > 0">
            <button v-if="!askingToClear" type="button" class="link" @click="askingToClear = true">
              Tout décocher
            </button>
            <span v-else class="confirm">
              <button type="button" class="link danger" @click="clearTicks">
                Oui, tout décocher
              </button>
              <button type="button" class="link" @click="askingToClear = false">Annuler</button>
            </span>
          </template>
        </div>
        <progress
          :value="totalDone"
          :max="view.lines.length"
          aria-label="Documents faits"
        ></progress>
        <p class="hint">Coche ce qui est fait : tes coches restent sur cet appareil.</p>
      </section>

      <div class="tools">
        <label class="field">
          <span class="field-name">Chercher un document</span>
          <input v-model="words" type="search" placeholder="budget, essais, sécurité…" />
        </label>
        <details class="filters">
          <summary>
            Filtrer<span v-if="filterCount > 0" class="filter-count"> ({{ filterCount }})</span>
          </summary>
          <div class="filter-fields">
            <label class="field">
              <span class="field-name">Je suis</span>
              <select
                name="actor"
                :value="choices.actor ?? ''"
                @change="choose({ actor: ($event.target as HTMLSelectElement).value })"
              >
                <option value="">Tout le monde</option>
                <optgroup v-for="group in map.groups" :key="group.id" :label="group.name">
                  <option
                    v-for="actor in map.actors.filter((candidate) => candidate.group === group.id)"
                    :key="actor.id"
                    :value="actor.id"
                  >
                    {{ actor.name }}
                  </option>
                </optgroup>
              </select>
            </label>
            <label class="field">
              <span class="field-name">Taille du projet</span>
              <select
                name="size"
                :value="choices.size ?? ''"
                @change="choose({ size: ($event.target as HTMLSelectElement).value })"
              >
                <option value="">Toutes</option>
                <option v-for="size in SIZES" :key="size.id" :value="size.id">
                  {{ size.name }}
                </option>
              </select>
            </label>
            <label class="check">
              <input
                type="checkbox"
                :checked="choices.decisiveOnly === true"
                @change="choose({ decisiveOnly: ($event.target as HTMLInputElement).checked })"
              />
              <span><span class="star">★</span> Les documents décisifs seulement</span>
            </label>
          </div>
        </details>
      </div>

      <details class="legend" :open="wideAtStart">
        <summary>Comprendre les couleurs et les signes</summary>
        <ul>
          <li v-for="group in map.groups" :key="group.id">
            <span class="swatch" :style="{ background: groupColour(group.id) }"></span>
            <span
              ><strong>{{ group.name }}</strong> {{ group.role }}</span
            >
          </li>
          <li>
            <span class="star sign">★</span>
            <span><strong>Document décisif</strong> s’il est raté, le projet l’est aussi</span>
          </li>
          <li>
            <span class="gate-sign sign">◆</span>
            <span><strong>Décision</strong> la question à trancher pour passer à la suite</span>
          </li>
        </ul>
        <p class="hint">La couleur est celle de l’équipe qui écrit le document.</p>
      </details>

      <div class="results">
        <p class="result-count" aria-live="polite">
          <template v-if="filtering">
            {{ view.shownCount }} document{{ view.shownCount > 1 ? 's' : '' }} trouvé{{
              view.shownCount > 1 ? 's' : ''
            }}
          </template>
        </p>
        <button
          v-if="filtering || filterCount > 0"
          type="button"
          class="link"
          @click="clearFilters"
        >
          Effacer les filtres
        </button>
        <button v-if="!filtering" type="button" class="link fold" @click="toggleAll">
          {{ allOpen ? 'Tout replier' : 'Tout déplier' }}
        </button>
        <div class="layouts" role="group" aria-label="Présentation">
          <button type="button" :aria-pressed="layout === 'table'" @click="layout = 'table'">
            Qui écrit quoi
          </button>
          <button type="button" :aria-pressed="layout === 'list'" @click="layout = 'list'">
            Liste
          </button>
        </div>
      </div>

      <ol class="phases" :class="{ 'phone-only': layout === 'table' }">
        <li
          v-for="phase in view.phases"
          v-show="!filtering || phase.shown.length > 0"
          :key="phase.id"
          class="phase"
          :class="{ complete: countDone(phase.all) === phase.all.length }"
        >
          <h2>
            <button
              type="button"
              :aria-expanded="isOpen(phase)"
              :aria-controls="`phase-${phase.id}`"
              :disabled="filtering"
              @click="togglePhase(phase.id)"
            >
              <span class="phase-number">{{ phase.number }}</span>
              <span class="phase-name">{{ phase.name }}</span>
              <span class="phase-count"
                >{{ countDone(phase.all) }}/{{ phase.all.length
                }}<span class="sr-only"> faits</span></span
              >
              <span class="chevron" aria-hidden="true">⌄</span>
            </button>
          </h2>
          <div v-show="isOpen(phase)" :id="`phase-${phase.id}`" class="phase-body">
            <ul class="documents">
              <li
                v-for="line in phase.shown"
                :key="line.document.id"
                class="document"
                :class="{ done: done.has(line.document.id) }"
                :style="{ '--group-colour': colourOf(line) }"
              >
                <label class="tick">
                  <input
                    type="checkbox"
                    :checked="done.has(line.document.id)"
                    :aria-label="`${line.document.title} : fait`"
                    @change="tick(line.document.id)"
                  />
                </label>
                <button type="button" class="open" @click="openDocument(line.document.id)">
                  <span class="document-title"
                    ><span class="number">{{ line.number }}</span> {{ line.document.title
                    }}<template v-if="line.decisive"
                      >{{ '\u00A0' }}<span class="star" aria-hidden="true">★</span
                      ><span class="sr-only">décisif</span></template
                    ></span
                  >
                  <span class="who">
                    <template v-if="line.role && choices.actor"
                      >{{ actorName(choices.actor) }} : {{ ROLES[line.role] }}</template
                    >
                    <template v-else>{{ actorName(line.document.author) }}</template>
                  </span>
                </button>
              </li>
            </ul>
            <div v-if="!filtering" class="gate">
              <p class="gate-name"><span class="gate-sign">◆</span> {{ phase.gate.name }}</p>
              <p>{{ phase.gate.question }}</p>
              <p class="who">
                Décide : {{ actorName(phase.gate.decider)
                }}<template v-if="phase.gate.evidence.length > 0">
                  · {{ countDone(phase.gate.evidence) }} preuve{{
                    countDone(phase.gate.evidence) > 1 ? 's' : ''
                  }}
                  sur {{ phase.gate.evidence.length }}</template
                >
              </p>
            </div>
          </div>
        </li>
      </ol>

      <ActorTable
        v-if="view.shownCount > 0"
        class="wide-only"
        :class="{ hidden: layout === 'list' }"
        :view="view"
        :rows="rows"
        :done="done"
        @open="openDocument"
      />
      <p v-if="view.shownCount === 0" class="nothing">
        Aucun document ne correspond. Essaie un autre mot ou efface les filtres.
      </p>

      <DocumentSheet
        v-if="sheet"
        :sheet="sheet"
        :actors="actors"
        :phase="sheetPhase ?? ''"
        :course-titles="courseTitles"
        :done="done.has(sheet.line.document.id)"
        @close="closeDocument"
        @open="openDocument"
        @toggle="tick(sheet.line.document.id)"
      />
    </template>
  </main>
</template>

<style scoped>
/* A phone first; the wider screens only add to it, at the end. */
.project-page {
  box-sizing: border-box;
  max-width: 78rem;
  margin: 0 auto;
  padding: 1rem;
}

.command {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.prompt,
.phase-number {
  color: var(--color-green);
}

.intro {
  margin: 0.25rem 0 1rem;
  color: var(--color-muted);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field-name {
  font-weight: 600;
}

/* 16 px at least: a phone zooms on a field written smaller. */
select,
input[type='search'] {
  box-sizing: border-box;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: max(1rem, 16px);
}

.project-card {
  margin: 0.75rem 0 1rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-surface);
}

.project-card p {
  margin: 0;
}

.project-card .watch {
  margin-top: 0.5rem;
}

.watch strong {
  color: var(--color-orange);
}

.done-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  min-height: 2.75rem;
  margin-top: 0.25rem;
}

.confirm {
  display: flex;
  gap: 1rem;
}

progress {
  display: block;
  width: 100%;
  height: 0.5rem;
  border: 0;
  border-radius: 999px;
  overflow: hidden;
  background: var(--color-border);
  accent-color: var(--color-green);
}

progress::-webkit-progress-bar {
  background: var(--color-border);
}

progress::-webkit-progress-value {
  background: var(--color-green);
}

progress::-moz-progress-bar {
  background: var(--color-green);
}

.hint {
  color: var(--color-muted);
  font-size: 0.85rem;
}

.project-card .hint {
  margin-top: 0.5rem;
}

.link {
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  font-size: 0.92rem;
  text-decoration: underline;
  cursor: pointer;
}

.link.danger {
  color: var(--color-pink);
}

summary {
  display: list-item;
  padding: 0.6rem 0;
  color: var(--color-accent);
  cursor: pointer;
}

.filter-fields {
  display: grid;
  gap: 0.75rem;
  padding: 0.25rem 0 0.75rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 2.75rem;
  cursor: pointer;
}

.check input,
.tick input {
  flex: none;
  width: 1.3rem;
  height: 1.3rem;
  margin: 0;
  accent-color: var(--color-green);
}

.star {
  color: var(--color-yellow);
}

.gate-sign {
  color: var(--color-pink);
}

.legend ul {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.92rem;
}

.legend li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
}

.legend strong {
  display: block;
}

.swatch {
  flex: none;
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 0.2rem;
}

.sign {
  flex: none;
  width: 0.9rem;
  text-align: center;
}

.results {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1rem;
}

.result-count {
  flex: 1;
  margin: 0;
}

.phases {
  margin: 0;
  padding: 0;
  list-style: none;
}

.phase {
  margin-bottom: 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
}

.phase h2 {
  margin: 0;
  font-size: 1.05rem;
  line-height: 1.35;
}

.phase h2 button {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  width: 100%;
  min-height: 3.25rem;
  padding: 0.5rem 0.9rem;
  border: 0;
  border-radius: 0.75rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-weight: 650;
  text-align: left;
  cursor: pointer;
}

.phase h2 button:disabled {
  cursor: default;
}

.phase h2 button:disabled .chevron {
  visibility: hidden;
}

.phase-number,
.phase-count {
  font-family: var(--font-code);
}

.phase-name {
  flex: 1;
}

.phase-count {
  color: var(--color-muted);
  font-size: 0.85rem;
  font-weight: 400;
}

.phase.complete .phase-count {
  color: var(--color-green);
}

.chevron {
  transition: transform 0.2s;
}

[aria-expanded='true'] .chevron {
  transform: rotate(180deg);
}

.documents {
  margin: 0;
  padding: 0;
  list-style: none;
}

.document {
  display: flex;
  border-top: 1px solid var(--color-border);
  border-left: 4px solid var(--group-colour);
}

.tick {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3rem;
  cursor: pointer;
}

.open {
  flex: 1;
  min-width: 0;
  min-height: 3.25rem;
  padding: 0.5rem 0.75rem 0.5rem 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.open:hover .document-title {
  color: var(--color-accent);
}

.document-title,
.who {
  display: block;
}

.number {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.who {
  color: var(--color-muted);
  font-size: 0.87rem;
}

.document.done .document-title {
  color: var(--color-muted);
  text-decoration: line-through;
}

.gate {
  padding: 0.75rem 0.9rem;
  border-top: 1px solid var(--color-border);
  border-radius: 0 0 0.75rem 0.75rem;
  background: var(--color-glow-violet);
}

.gate p {
  margin: 0;
}

.gate-name {
  font-weight: 650;
}

.gate .who {
  margin-top: 0.25rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.layouts,
.wide-only,
.hidden {
  display: none;
}

@media (min-width: 40rem) {
  .filter-fields {
    grid-template-columns: 1fr 1fr;
  }

  .legend ul {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 64rem) {
  .legend ul {
    grid-template-columns: repeat(3, 1fr);
  }

  .type-field {
    max-width: 36rem;
  }

  .tools {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
    gap: 0 1.5rem;
  }

  .filters summary {
    margin-top: 1.9rem;
  }

  .layouts {
    display: inline-flex;
    margin: 0.5rem 0;
    border: 1px solid var(--color-border);
    border-radius: 999px;
    overflow: hidden;
  }

  .layouts button {
    padding: 0.45rem 1rem;
    border: 0;
    background: transparent;
    color: var(--color-muted);
    font: inherit;
    cursor: pointer;
  }

  .layouts button[aria-pressed='true'] {
    background: linear-gradient(90deg, var(--color-glow-accent), var(--color-glow-violet));
    color: var(--color-text);
    font-weight: 600;
  }

  .wide-only:not(.hidden) {
    display: block;
  }

  .phone-only,
  .results:has([aria-pressed='true']:first-child) .fold {
    display: none;
  }

  .documents {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chevron {
    transition: none;
  }
}
</style>
