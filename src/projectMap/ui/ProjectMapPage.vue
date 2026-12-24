<script setup lang="ts">
/**
 * « Projet industriel »: who writes what, from the need to production. The
 * visitor says which project they have; the map, the gates and the parts
 * below follow. A phone opens on the list by actor, a wide screen on the map;
 * both have the two, and the list by phase.
 */
import { computed, inject, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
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
import AssistantSection from './AssistantSection.vue'
import CourseSection from './CourseSection.vue'
import DocumentFolds from './DocumentFolds.vue'
import DocumentSheet from './DocumentSheet.vue'
import ExchangeTable from './ExchangeTable.vue'
import GateSheet from './GateSheet.vue'
import MapLegend from './MapLegend.vue'
import ProjectPicker from './ProjectPicker.vue'
import RulesSection from './RulesSection.vue'
import SwimlaneMap from './SwimlaneMap.vue'
import TypeComparison from './TypeComparison.vue'
import { addressOfChoices, choicesFromAddress, type ProjectAddress } from './projectAddress.ts'
import { projectMapSourceKey, projectProgressStoreKey } from './projectMapDependencies.ts'

const PAGE_TITLE = 'Projet industriel'
/** From this width the map is comfortable, and the parts below are open. */
const WIDE_SCREEN = '(min-width: 64rem)'
const SIZES: readonly { readonly id: ProjectSize; readonly name: string }[] = [
  { id: 'small', name: 'Petit : l’essentiel' },
  { id: 'medium', name: 'Moyen' },
  { id: 'large', name: 'Grand' },
]
type Layout = 'map' | 'actor' | 'phase'
const LAYOUTS: readonly { readonly id: Layout; readonly name: string }[] = [
  { id: 'map', name: 'Carte' },
  { id: 'actor', name: 'Par métier' },
  { id: 'phase', name: 'Par phase' },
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
const layout = ref<Layout>(wide ? 'map' : 'actor')
const overview = ref(false)
const progress = shallowRef(store?.load() ?? EMPTY_PROJECT_PROGRESS)
const askingToClear = ref(false)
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
    <p class="command" aria-hidden="true"><span class="prompt">$ cd</span> ~/projet-industriel</p>
    <h1 class="aurora-title">Qui écrit quoi, du besoin à la mise en service</h1>
    <p class="intro">
      Tous les documents d'un projet industriel : qui les écrit, qui les valide, dans quel ordre.
      Touche un document pour voir ses échanges.
    </p>

    <ErrorNotice
      v-if="failed"
      kind="network"
      title="Chargement impossible"
      message="La carte n'a pas pu être chargée. Vérifie ta connexion puis réessaie."
      @retry="load"
    />
    <p v-else-if="!map || !view || !wholeView" aria-live="polite">Chargement de la carte…</p>

    <template v-else>
      <div ref="picker" class="picker-place">
        <ProjectPicker :map="map" :view="wholeView" @choose="chooseType" @open="openDocument" />
      </div>

      <section class="progress-card" aria-label="Ton avancement">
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
        </details>
      </div>

      <div class="results">
        <div class="layouts" role="group" aria-label="Présentation">
          <button
            v-for="item in LAYOUTS"
            :key="item.id"
            type="button"
            :aria-pressed="layout === item.id"
            @click="layout = item.id"
          >
            {{ item.name }}
          </button>
        </div>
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
      <template v-if="layout === 'map'">
        <p v-if="!wide" class="hint">Fais glisser la carte vers la gauche pour voir la suite.</p>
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
      </template>
      <DocumentFolds
        v-else-if="view.shownCount > 0"
        :layout="layout"
        :view="view"
        :actor-rows="actorGroups(map, view)"
        :actors="actors"
        :done="done"
        :filtering="filtering"
        v-bind="choices.actor ? { actor: choices.actor } : {}"
        @open="openDocument"
        @toggle="tick"
      />

      <details class="part" :open="wide">
        <summary><h2>Ce que l'IA peut faire, phase par phase</h2></summary>
        <AssistantSection :view="wholeView" />
      </details>
      <details class="part" :open="wide">
        <summary><h2>Tous les échanges, document par document</h2></summary>
        <ExchangeTable :view="wholeView" :actors="map.actors" @open="openDocument" />
      </details>
      <details v-if="courses.length > 0" class="part" :open="wide">
        <summary><h2>Les cours, au moment où ils servent</h2></summary>
        <CourseSection
          :phases="courses"
          :view="wholeView"
          :course-titles="courseTitles"
          @open="openDocument"
        />
      </details>
      <details class="part" :open="wide">
        <summary><h2>Tous les types de projet, comparés</h2></summary>
        <TypeComparison :map="map" @choose="chooseComparedType" />
      </details>
      <details class="part" :open="wide">
        <summary><h2>Les règles à connaître</h2></summary>
        <RulesSection />
      </details>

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

.prompt {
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

.layouts {
  display: flex;
  width: 100%;
  margin: 0 0 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  overflow: hidden;
}

.layouts button {
  flex: 1 0 auto;
  min-height: 2.75rem;
  padding: 0.45rem 0.75rem;
  white-space: nowrap;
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

.picker-place {
  scroll-margin-top: 5rem;
}

.progress-card {
  margin: 1rem 0;
  padding: 0.5rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-surface);
}

.progress-card .hint {
  margin: 0.4rem 0;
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

.part {
  margin-top: 0.75rem;
  border-top: 1px solid var(--color-border);
}

.part h2 {
  display: inline;
  color: var(--color-text);
  font-size: 1.2rem;
}

@media (min-width: 40rem) {
  .filter-fields,
  .traits {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 64rem) {
  .project-page {
    max-width: 96rem;
    padding-inline: 1.5rem;
  }

  .tools {
    display: grid;
    grid-template-columns: 24rem minmax(0, 1fr);
    align-items: start;
    gap: 0 1.5rem;
  }

  .filters summary {
    margin-top: 1.9rem;
  }

  .traits {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .layouts {
    width: auto;
    margin-bottom: 0.5rem;
  }

  .part {
    margin-top: 1.75rem;
    padding-top: 0.75rem;
  }

  .part h2 {
    font-size: 1.5rem;
  }
}
</style>
