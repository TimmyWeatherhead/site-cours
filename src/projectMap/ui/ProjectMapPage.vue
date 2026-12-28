<script setup lang="ts">
/**
 * « Projet industriel »: who writes what, from the need to production. The
 * visitor picks a phase on the chevrons and finds its documents on a thread;
 * the kind of project adapts them all. The same documents are also listed by
 * actor, and drawn on the whole map.
 */
import { computed, inject, nextTick, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import BackToCourses from '../../navigation/ui/BackToCourses.vue'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import { draftingBrief } from '../application/draftingBrief.ts'
import { coursesByPhase } from '../application/projectCourses.ts'
import {
  actorGroups,
  documentSheet,
  projectView,
  type DocumentLine,
  type ProjectChoices,
} from '../application/projectView.ts'
import type { DocumentMap, ProjectSize } from '../domain/documentMap.ts'
import {
  clearDone,
  documentsDone,
  EMPTY_PROJECT_PROGRESS,
  GENERAL_PROJECT,
  toggleDone,
} from '../domain/projectProgress.ts'
import ActorFolds from './ActorFolds.vue'
import AssistantSection from './AssistantSection.vue'
import CourseSection from './CourseSection.vue'
import DocumentSheet from './DocumentSheet.vue'
import ExchangeTable from './ExchangeTable.vue'
import GateSheet from './GateSheet.vue'
import MapLegend from './MapLegend.vue'
import PhaseDocuments from './PhaseDocuments.vue'
import PhaseSteps from './PhaseSteps.vue'
import ProjectPicker from './ProjectPicker.vue'
import RulesSection from './RulesSection.vue'
import SwimlaneMap from './SwimlaneMap.vue'
import TypeComparison from './TypeComparison.vue'
import { addressOfChoices, choicesFromAddress, type ProjectAddress } from './projectAddress.ts'
import { projectMapSourceKey, projectProgressStoreKey } from './projectMapDependencies.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

const PAGE_TITLE = 'Projet industriel'
/** From this width a sheet leaves the map in sight, and the chevrons lie side by side. */
const WIDE_SCREEN = '(min-width: 64rem)'
const SIZES: readonly { readonly id: ProjectSize; readonly name: string }[] = [
  { id: 'small', name: 'Petit : l’essentiel' },
  { id: 'medium', name: 'Moyen' },
  { id: 'large', name: 'Grand' },
]
type Layout = 'map' | 'actor' | 'phase'
const LAYOUTS: readonly { readonly id: Layout; readonly name: string }[] = [
  { id: 'phase', name: 'Par étape' },
  { id: 'actor', name: 'Par métier' },
  { id: 'map', name: 'Carte' },
]

const source = inject(projectMapSourceKey)
const store = inject(projectProgressStoreKey, undefined)
const repository = useContentRepository()
const route = useRoute()
const router = useRouter()

const map = shallowRef<DocumentMap>()
const failed = ref(false)
const courseTitles = shallowRef<ReadonlyMap<string, string>>(new Map())
const words = ref('')
const wide = window.matchMedia?.(WIDE_SCREEN).matches === true
const layout = ref<Layout>('phase')
const overview = ref(false)
const progress = shallowRef(store?.load() ?? EMPTY_PROJECT_PROGRESS)
const askingToClear = ref(false)
/** The panel open under the choices: the kinds of project, or the filters. */
const panel = ref<'type' | 'filters'>()
const togglePanel = (name: 'type' | 'filters') =>
  (panel.value = panel.value === name ? undefined : name)
const picker = useTemplateRef<HTMLElement>('picker')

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
/** The map keeps every document, and dims the ones the filters leave out. */
const wholeView = computed(() => {
  if (!map.value) return undefined
  const { type, size, traits } = choices.value
  const project: ProjectChoices = {
    ...(type ? { type } : {}),
    ...(size ? { size } : {}),
    ...(traits ? { traits } : {}),
  }
  return projectView(map.value, project)
})
const actors = computed(() => new Map(map.value?.actors.map((actor) => [actor.id, actor])))
const actorName = (id: string) => actors.value.get(id)?.name ?? id
const courses = computed(() =>
  map.value && wholeView.value
    ? coursesByPhase(map.value, wholeView.value, (id) => courseTitles.value.has(id))
    : [],
)

const filterCount = computed(
  () =>
    [
      choices.value.actor,
      choices.value.size,
      choices.value.decisiveOnly,
      choices.value.traits,
    ].filter(Boolean).length,
)
const filtering = computed(
  () =>
    choices.value.actor !== undefined ||
    choices.value.decisiveOnly === true ||
    words.value.trim() !== '',
)

type Change = {
  readonly [Key in keyof ProjectAddress]?: ProjectAddress[Key] | '' | undefined
}
function choose(change: Change) {
  const next = { ...choices.value, ...change } as ProjectAddress
  return router.replace({ query: addressOfChoices(next) })
}
function chooseType(type: string | undefined) {
  askingToClear.value = false
  return choose({ type, traits: undefined, document: undefined, gate: undefined })
}
async function chooseComparedType(type: string) {
  await chooseType(type)
  panel.value = 'type'
  await nextTick()
  picker.value?.scrollIntoView?.()
}
function toggleTrait(id: string) {
  const traits = new Set(view.value?.traits)
  if (!traits.delete(id)) traits.add(id)
  void choose({ traits: [...traits] })
}
function clearFilters() {
  words.value = ''
  void choose({
    actor: undefined,
    size: undefined,
    decisiveOnly: undefined,
    traits: undefined,
  })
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

// --- the phase whose documents are listed
const firstToDo = ref<string>()
/** Each kind of project opens on the first phase that still has something to do. */
watch(
  () => wholeView.value?.scope,
  () => {
    const phases = wholeView.value?.phases ?? []
    firstToDo.value = (phases.find((phase) => countDone(phase.all) < phase.all.length) ?? phases[0])
      ?.id
  },
  { immediate: true },
)
const currentPhase = computed(() => choices.value.phase ?? firstToDo.value)
/** The filters look in every phase; else one phase is open at a time. */
const listedPhases = computed(
  () =>
    view.value?.phases.filter((phase) =>
      filtering.value ? phase.shown.length > 0 : phase.id === currentPhase.value,
    ) ?? [],
)
async function choosePhase(id: string) {
  await choose({ phase: id })
  if (filtering.value || !wide) document.getElementById(`etape-${id}`)?.scrollIntoView?.()
}

// --- the sheet of a document or of a gate; « back » closes the one opened from this page
let openedHere = false
const sheet = computed(() =>
  view.value && choices.value.document
    ? documentSheet(view.value, choices.value.document)
    : undefined,
)
const phaseOf = (id: string | undefined) => view.value?.phases.find((phase) => phase.id === id)
const gate = computed(() => (sheet.value ? undefined : phaseOf(choices.value.gate)))
const brief = computed(() =>
  map.value && view.value && sheet.value
    ? draftingBrief(map.value, view.value, sheet.value, courseTitles.value)
    : '',
)
const docked = computed(() => wide && layout.value === 'map')

function openSheet(change: Pick<ProjectAddress, 'document' | 'gate'>) {
  const others = { ...choices.value }
  delete others.document
  delete others.gate
  const query = addressOfChoices({ ...others, ...change })
  if (sheet.value || gate.value) return router.replace({ query })
  openedHere = true
  return router.push({ query })
}
const openDocument = (id: string) => openSheet({ document: id })
/** On the map, a second click on what is open closes it. */
const pickDocument = (id: string) =>
  id === choices.value.document ? closeSheet() : openDocument(id)
const pickGate = (id: string) => (gate.value?.id === id ? closeSheet() : openSheet({ gate: id }))
function closeSheet() {
  if (openedHere) router.back()
  else void choose({ document: undefined, gate: undefined })
  openedHere = false
}

/** What stays bright on the map: the exchanges of the open sheet, or what the filters keep. */
const related = computed<ReadonlySet<string> | undefined>(() => {
  const ids = (lines: readonly DocumentLine[]) => new Set(lines.map((line) => line.document.id))
  if (sheet.value) return ids([sheet.value.line, ...sheet.value.inputs, ...sheet.value.uses])
  if (gate.value) return ids(gate.value.gate.evidence)
  if (filtering.value) return ids(view.value?.phases.flatMap((phase) => phase.shown) ?? [])
  return undefined
})
</script>

<template>
  <main class="project-page">
    <header class="project-head">
      <div class="band">
        <div class="share-row">
          <BackToCourses />
          <ShareButton />
        </div>
        <h1>Projet industriel</h1>
        <p class="lead">Qui écrit quoi, du besoin à la mise en service.</p>
        <p>
          Acheter une machine, déplacer un atelier, lancer un produit : à chaque étape, des
          documents sont écrits, puis validés. Cette page les montre tous, dans l'ordre.
        </p>
      </div>
    </header>

    <ErrorNotice
      v-if="failed"
      class="band"
      kind="network"
      title="Chargement impossible"
      message="La carte n'a pas pu être chargée. Vérifie ta connexion puis réessaie."
      @retry="load"
    />
    <p v-else-if="!map || !view || !wholeView" class="band loading" aria-live="polite">
      Chargement de la carte…
    </p>

    <template v-else>
      <div class="band">
        <div class="choices">
          <button
            type="button"
            class="choice"
            aria-controls="type-de-projet"
            :aria-expanded="panel === 'type'"
            @click="togglePanel('type')"
          >
            Type de projet : <strong>{{ wholeView.type?.name ?? 'général' }}</strong>
          </button>
          <button
            type="button"
            class="choice"
            aria-controls="filtres"
            :aria-expanded="panel === 'filters'"
            @click="togglePanel('filters')"
          >
            Chercher, filtrer<template v-if="filterCount > 0"> ({{ filterCount }})</template>
          </button>
          <div class="layouts" role="group" aria-label="Présentation">
            <button
              v-for="item in LAYOUTS"
              :key="item.id"
              type="button"
              class="choice"
              :aria-pressed="layout === item.id"
              @click="layout = item.id"
            >
              {{ item.name }}
            </button>
          </div>
        </div>

        <div v-show="panel === 'type'" id="type-de-projet" ref="picker" class="picker-place">
          <ProjectPicker :map="map" :view="wholeView" @choose="chooseType" @open="openDocument" />
        </div>
        <div v-show="panel === 'filters'" id="filtres" class="filters">
          <label class="field">
            <span class="field-name">Chercher un document</span>
            <input v-model="words" type="search" placeholder="budget, essais, sécurité…" />
          </label>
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
                @change="
                  choose({ size: ($event.target as HTMLSelectElement).value as ProjectSize | '' })
                "
              >
                <option value="">Toutes</option>
                <option v-for="size in SIZES" :key="size.id" :value="size.id">
                  {{ size.name }}
                </option>
              </select>
            </label>
            <label class="check">
              <input
                name="decisive"
                type="checkbox"
                :checked="choices.decisiveOnly === true"
                @change="choose({ decisiveOnly: ($event.target as HTMLInputElement).checked })"
              />
              <span><span class="star">★</span> Les documents décisifs seulement</span>
            </label>
          </div>
          <fieldset class="traits">
            <legend>Ce que le projet comporte</legend>
            <label v-for="trait in map.traits" :key="trait.id" class="check">
              <input
                type="checkbox"
                :checked="view.traits.includes(trait.id)"
                @change="toggleTrait(trait.id)"
              />
              <span>{{ trait.name }}</span>
            </label>
          </fieldset>
        </div>

        <section class="progress-line" aria-label="Ton avancement">
          <div class="done-line">
            <span aria-live="polite"
              ><strong>{{ totalDone }}</strong> fait{{ totalDone > 1 ? 's' : '' }} sur
              {{ view.lines.length }} documents</span
            >
            <template v-if="totalDone > 0">
              <button
                v-if="!askingToClear"
                type="button"
                class="link"
                @click="askingToClear = true"
              >
                Tout décocher
              </button>
              <span v-else class="confirm">
                <button type="button" class="link danger" @click="clearTicks">
                  Oui, tout décocher
                </button>
                <button type="button" class="link" @click="askingToClear = false">Annuler</button>
              </span>
            </template>
            <span v-else class="hint">Coche ce qui est fait : c'est gardé sur cet appareil.</span>
          </div>
          <progress
            v-if="totalDone > 0"
            :value="totalDone"
            :max="view.lines.length"
            aria-label="Documents faits"
          ></progress>
        </section>

        <div v-if="layout === 'map' || filtering || filterCount > 0" class="results">
          <label v-if="layout === 'map'" class="check">
            <input v-model="overview" type="checkbox" />
            <span>Vue d'ensemble</span>
          </label>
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
        </div>

        <p v-if="view.shownCount === 0" class="nothing">
          Aucun document ne correspond. Essaie un autre mot ou efface les filtres.
        </p>
        <template v-if="layout === 'phase' && view.shownCount > 0">
          <p v-if="!filtering" class="how">
            Choisis ton type de projet, puis une étape. Chaque document dit qui l'écrit, à partir de
            quoi, et quels cours aident à le rédiger.
          </p>
          <PhaseSteps
            :phases="view.phases"
            v-bind="!filtering && currentPhase ? { current: currentPhase } : {}"
            @choose="choosePhase"
          />
          <PhaseDocuments
            v-for="phase in listedPhases"
            :key="phase.id"
            :phase="phase"
            :actors="actors"
            :done="done"
            v-bind="choices.actor ? { actor: choices.actor } : {}"
            @open="openDocument"
            @toggle="tick"
            @gate="openSheet({ gate: phase.id })"
          />
        </template>
      </div>
      <div v-if="layout === 'map'" class="band map-band">
        <SwimlaneMap
          :view="wholeView"
          :groups="actorGroups(map, wholeView)"
          :actors="actors"
          :main-thread="map.mainThread"
          :done="done"
          :overview="overview"
          :related="related"
          v-bind="{
            ...(sheet ? { selected: sheet.line.document.id } : {}),
            ...(gate ? { gate: gate.id } : {}),
            ...(choices.actor ? { actor: choices.actor } : {}),
          }"
          @open="pickDocument"
          @gate="pickGate"
          @actor="choose({ actor: choices.actor === $event ? undefined : $event })"
        />
        <MapLegend :groups="map.groups" />
      </div>
      <div class="band">
        <ActorFolds
          v-if="layout === 'actor' && view.shownCount > 0"
          :view="view"
          :actor-rows="actorGroups(map, view)"
          :actors="actors"
          :done="done"
          :filtering="filtering"
          @open="openDocument"
          @toggle="tick"
        />

        <details class="part">
          <summary><h2>Ce que l'IA peut faire, étape par étape</h2></summary>
          <AssistantSection :view="wholeView" />
        </details>
        <details class="part">
          <summary><h2>Tous les échanges, document par document</h2></summary>
          <ExchangeTable :view="wholeView" :actors="map.actors" @open="openDocument" />
        </details>
        <details v-if="courses.length > 0" class="part">
          <summary><h2>Les cours, au moment où ils servent</h2></summary>
          <CourseSection
            :phases="courses"
            :view="wholeView"
            :course-titles="courseTitles"
            @open="openDocument"
          />
        </details>
        <details class="part">
          <summary><h2>Tous les types de projet, comparés</h2></summary>
          <TypeComparison :map="map" @choose="chooseComparedType" />
        </details>
        <details class="part">
          <summary><h2>Les règles à connaître</h2></summary>
          <RulesSection />
        </details>
        <!-- Asked by Timmy on 2026-12-27. -->
        <p class="notice">
          Cette démarche est issue de mes cours et sert à apprendre. Elle n'est pas contractuelle :
          elle ne remplace ni un contrat, ni les procédures de ton entreprise, ni la réglementation.
        </p>
      </div>

      <DocumentSheet
        v-if="sheet"
        :key="`document-${docked}`"
        :sheet="sheet"
        :actors="actors"
        :phase="phaseOf(sheet.line.document.phase)?.name ?? ''"
        :course-titles="courseTitles"
        :done="done.has(sheet.line.document.id)"
        :docked="docked"
        :brief="brief"
        @close="closeSheet"
        @open="openDocument"
        @toggle="tick(sheet.line.document.id)"
      />
      <GateSheet
        v-else-if="gate"
        :key="`gate-${docked}`"
        :phase="gate"
        :decider="actorName(gate.gate.decider)"
        :done="done"
        :docked="docked"
        @close="closeSheet"
        @open="openDocument"
      />
    </template>
  </main>
</template>

<style scoped>
/* A phone first; the wider screens only add to it, at the end. */
.band {
  box-sizing: border-box;
  max-width: var(--page-width);
  margin-inline: auto;
  padding-inline: max(1rem, 2.4vw);
}

/* The colours of the phases, from the need to the last one. */
.project-head {
  padding-block: 0.5rem 1.25rem;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
  color: var(--color-background);
}

.project-head :focus-visible {
  outline-color: var(--color-background);
}

h1 {
  margin: 0;
  font-size: clamp(1.75rem, 4.6vw, 3rem);
  letter-spacing: -0.025em;
  line-height: 1.05;
}

.project-head p {
  max-width: 44em;
  margin: 0.5rem 0 0;
}

.project-head .lead {
  font-weight: 650;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-top: 1.25rem;
}

/* As the school years of the page « Cours ». */
.choice {
  min-height: 2.75rem;
  padding: 0.375rem 0.875rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.choice:hover {
  border-color: var(--color-text);
}

.choice[aria-expanded]::after {
  content: ' +' / '';
}

.choice[aria-expanded='true']::after {
  content: ' −' / '';
}

.choice[aria-pressed='true'] {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-background);
  font-weight: 650;
}

.how {
  margin: 0.25rem 0 0.875rem;
  color: var(--color-muted);
}

.filters {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--color-surface);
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
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: max(1rem, 16px);
}

.done-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1.25rem;
  min-height: 2.75rem;
  margin-top: 0.5rem;
}

.confirm {
  display: flex;
  gap: 1rem;
}

progress {
  display: block;
  width: 100%;
  height: 3px;
  border: 0;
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

.filter-fields {
  display: grid;
  margin-top: 1rem;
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

.check input {
  flex: none;
  width: 1.3rem;
  height: 1.3rem;
  margin: 0;
  accent-color: var(--color-green);
}

.star {
  color: var(--color-yellow);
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

.results {
  margin-top: 0.75rem;
}

.traits {
  display: grid;
  min-width: 0;
  gap: 0 1.25rem;
  margin: 0 0 0.75rem;
  padding: 0;
  border: 0;
  font-size: 0.95rem;
}

.traits legend {
  padding: 0;
  font-weight: 600;
}

.layouts {
  display: flex;
  gap: 0.5rem;
}

.picker-place {
  margin-top: 1rem;
  scroll-margin-top: calc(var(--header-height, 0px) + 1rem);
}

/* The other parts, folded, as the other ways in of the page « Cours ». */
.part {
  border-bottom: 1px solid var(--color-border);
}

.part:first-of-type {
  margin-top: 2.5rem;
  border-top: 1px solid var(--color-border);
}

.part summary {
  padding: 0.875rem 0;
  list-style: none;
  cursor: pointer;
}

.part summary::-webkit-details-marker {
  display: none;
}

.part h2 {
  display: inline;
  font-size: 1.1875rem;
  font-weight: 650;
}

.part summary::after {
  color: var(--color-muted);
  content: ' +' / '';
}

.part[open] summary::after {
  content: ' −' / '';
}

.part summary:hover h2 {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.notice {
  max-width: 44em;
  margin: 1.5rem 0 2rem;
  color: var(--color-muted);
}

@media (min-width: 40rem) {
  .filter-fields,
  .traits {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 64rem) {
  /* The whole map takes the width of the screen: eight phases side by side. */
  .map-band {
    max-width: 118rem;
  }

  .layouts {
    margin-left: auto;
  }

  .traits {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
