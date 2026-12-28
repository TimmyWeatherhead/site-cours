<script setup lang="ts">
/**
 * The « Métiers » tab of the home page: the visitor chooses a sector, a
 * function and a post, and sees the courses the career needs, in two views
 * (proposals 1 + 2 chosen by the author):
 *  - the roadmap: the courses in the order to read them, by school year, the
 *    essential ones in bold; the view of smartphones and of printing;
 *  - the layered graph: one band per school year, easiest at the bottom,
 *    the courses linked by their prerequisites and the job on top, linked to
 *    its essential courses; the view of wide screens.
 * Under them, the tips and memos of these courses (domain/careerSheets.ts).
 * The choices live in the address, so a roadmap can be shared.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import BackToCourses from '../../navigation/ui/BackToCourses.vue'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import {
  roadmapFor,
  type CareerGuideDocument,
  type CareerSelection,
} from '../application/careerGuide.ts'
import type { RoadmapStep } from '../domain/careerRoadmap.ts'
import { careerSheets } from '../domain/careerSheets.ts'
import { addressOfSelection, selectionFromAddress } from './careerAddress.ts'
import { useCareerGuideSource } from './careerGuideSource.ts'
import { layeredGraph } from './layeredGraph.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

/** Colours of the subjects, in the order of the catalog (tokens of base.css). */
const SUBJECT_COLOURS = [
  'var(--color-accent)',
  'var(--color-green)',
  'var(--color-violet)',
  'var(--color-orange)',
  'var(--color-cyan)',
  'var(--color-pink)',
  'var(--color-yellow)',
]
const NO_GRADE = 'Sans classe'
/** From this width, the graph is shown first; below, the roadmap. */
const WIDE_SCREEN = '(min-width: 48rem)'
const GRAPH = { width: 1000, maxPerRow: 5, rowHeight: 66, top: 96, bottom: 24, left: 96 }
/** The graph names a course by the words before « : » of its title. */
const TITLE_SEPARATOR = ' : '
const NODE_HEIGHT = 36
/** Average width of a character of the graph's text, to shorten long titles. */
const CHAR_WIDTH = 6.5
const JOB_WIDTH = 420

type View = 'roadmap' | 'graph'
type PageState =
  { status: 'loading' } | { status: 'error' } | { status: 'found'; guide: CareerGuideDocument }

const state = ref<PageState>({ status: 'loading' })
const source = useCareerGuideSource()
function load() {
  state.value = { status: 'loading' }
  if (source === undefined) {
    state.value = { status: 'error' }
    return
  }
  source.loadCareerGuide().then(
    (guide) => (state.value = { status: 'found', guide }),
    () => (state.value = { status: 'error' }),
  )
}
load()

const view = ref<View>('roadmap')
onMounted(() => {
  if (window.matchMedia(WIDE_SCREEN).matches) view.value = 'graph'
})
onMounted(() => setPageTitle('Métiers'))
onBeforeUnmount(() => setPageTitle())

const route = useRoute()
const router = useRouter()
const guide = computed(() => (state.value.status === 'found' ? state.value.guide : undefined))
const selection = computed<CareerSelection | undefined>(() =>
  guide.value === undefined ? undefined : selectionFromAddress(route.query, guide.value),
)
function choose(change: Partial<Record<keyof CareerSelection, string>>) {
  if (selection.value === undefined) return
  const next: CareerSelection = { ...selection.value, ...change }
  const { sector, ...rest } = next
  void router.replace({
    query: addressOfSelection(sector === '' || sector === undefined ? rest : next),
  })
}

const functions = computed(() => guide.value?.families.flatMap((family) => family.functions) ?? [])
const chosenFunction = computed(() =>
  functions.value.find((fn) => fn.id === selection.value?.function),
)
const chosenPost = computed(() =>
  guide.value?.posts.find((post) => post.id === selection.value?.post),
)
const chosenSector = computed(() =>
  guide.value?.sectors.find((sector) => sector.id === selection.value?.sector),
)
const job = computed(() =>
  [chosenFunction.value?.name, chosenPost.value?.name].filter(Boolean).join(' · '),
)
const targetGrade = computed(
  () => guide.value?.grades.find((grade) => grade.id === chosenPost.value?.targetGrade)?.name,
)

const roadmap = computed(() =>
  guide.value === undefined || selection.value === undefined
    ? undefined
    : roadmapFor(guide.value, selection.value),
)

/** The tips and memos of the career, each kind shown only when it has sheets. */
const sheetGroups = computed(() => {
  const sheets = careerSheets(roadmap.value?.steps ?? [], guide.value?.sheets ?? [])
  return [
    { name: 'Tips', sheets: sheets.tips },
    { name: 'Fiches mémo', sheets: sheets.memos },
  ].filter((group) => group.sheets.length > 0)
})

function gradeName(rank: number | null): string {
  return rank === null ? NO_GRADE : (guide.value?.grades[rank]?.name ?? NO_GRADE)
}
function colourOf(subject: string): string {
  const index = guide.value?.subjects.findIndex((candidate) => candidate.id === subject) ?? -1
  return SUBJECT_COLOURS[index % SUBJECT_COLOURS.length] ?? 'var(--color-muted)'
}
function subjectName(id: string): string {
  return guide.value?.subjects.find((subject) => subject.id === id)?.name ?? ''
}
function courseRoute(id: string): string {
  return `${COURSE_ROUTE}/${id}`
}

/** The steps by school year, numbered in the order to read them. */
const groups = computed(() => {
  const steps = roadmap.value?.steps ?? []
  const result: { rank: number | null; start: number; steps: RoadmapStep[] }[] = []
  steps.forEach((step, index) => {
    const last = result[result.length - 1]
    if (last?.rank === step.gradeRank) last.steps.push(step)
    else result.push({ rank: step.gradeRank, start: index + 1, steps: [step] })
  })
  return result
})

const legend = computed(() => {
  const used = new Set(roadmap.value?.steps.map((step) => step.subject))
  return (guide.value?.subjects ?? []).filter((subject) => used.has(subject.id))
})

const graph = computed(() => layeredGraph(roadmap.value?.steps ?? [], GRAPH))
const nodeById = computed(() => new Map(graph.value.nodes.map((node) => [node.id, node])))
const stepById = computed(() => new Map(roadmap.value?.steps.map((step) => [step.id, step])))
const jobCentre = { x: (GRAPH.width + GRAPH.left) / 2, y: GRAPH.top / 2 - 4 }

function curve(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const middle = (from.y + to.y) / 2
  return `M${from.x} ${from.y} C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`
}
const prerequisiteLinks = computed(() =>
  (roadmap.value?.edges ?? []).flatMap(([before, after]) => {
    const from = nodeById.value.get(before)
    const to = nodeById.value.get(after)
    const step = stepById.value.get(before)
    if (from === undefined || to === undefined || step === undefined) return []
    return [
      {
        key: `${before}>${after}`,
        path: curve(
          { x: from.x, y: from.y - NODE_HEIGHT / 2 },
          { x: to.x, y: to.y + NODE_HEIGHT / 2 },
        ),
        colour: colourOf(step.subject),
      },
    ]
  }),
)
const jobLinks = computed(() =>
  (roadmap.value?.steps ?? [])
    .filter((step) => step.essential)
    .flatMap((step) => {
      const node = nodeById.value.get(step.id)
      return node === undefined
        ? []
        : [
            {
              key: step.id,
              path: curve(
                { x: node.x, y: node.y - NODE_HEIGHT / 2 },
                { x: jobCentre.x, y: jobCentre.y + NODE_HEIGHT / 2 },
              ),
            },
          ]
    }),
)
function shortTitle(title: string, width: number): string {
  title = title.split(TITLE_SEPARATOR)[0] ?? title
  const room = Math.floor((width - 16) / CHAR_WIDTH)
  return title.length <= room ? title : `${title.slice(0, Math.max(room - 1, 1)).trimEnd()}…`
}
function openCourse(event: MouseEvent, id: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  void router.push(courseRoute(id))
}
</script>

<template>
  <main class="careers-page">
    <div class="share-row">
      <BackToCourses />
      <ShareButton />
    </div>
    <h1 class="page-title">Métiers</h1>
    <p class="tab-intro">
      Choisis un secteur, une fonction et un poste : voici les cours utiles, dans l'ordre où les
      lire et reliés par leurs prérequis.
    </p>

    <p v-if="state.status === 'loading'" class="loading" aria-live="polite">
      Chargement des métiers…
    </p>

    <ErrorNotice
      v-else-if="state.status === 'error'"
      kind="network"
      title="Chargement impossible"
      message="Les métiers n'ont pas pu être chargés. Vérifie ta connexion puis réessaie."
      @retry="load"
    />

    <template v-else-if="guide && selection">
      <form class="choices" @submit.prevent>
        <label>
          <span class="choice-name">Secteur</span>
          <select
            :value="selection.sector ?? ''"
            @change="choose({ sector: ($event.target as HTMLSelectElement).value })"
          >
            <option value="">Tous les secteurs</option>
            <option v-for="sector in guide.sectors" :key="sector.id" :value="sector.id">
              {{ sector.name }}
            </option>
          </select>
        </label>
        <label>
          <span class="choice-name">Fonction</span>
          <select
            :value="selection.function"
            @change="choose({ function: ($event.target as HTMLSelectElement).value })"
          >
            <optgroup
              v-for="family in guide.families"
              :key="`${family.name}/${family.subfamily ?? ''}`"
              :label="family.subfamily ? `${family.name} › ${family.subfamily}` : family.name"
            >
              <option v-for="fn in family.functions" :key="fn.id" :value="fn.id">
                {{ fn.name }}
              </option>
            </optgroup>
          </select>
        </label>
        <label>
          <span class="choice-name">Poste</span>
          <select
            :value="selection.post"
            @change="choose({ post: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="post in guide.posts" :key="post.id" :value="post.id">
              {{ post.name }}
            </option>
          </select>
        </label>
      </form>

      <section class="job" aria-live="polite">
        <h2 class="job-name">{{ job }}</h2>
        <p v-if="chosenFunction?.description">{{ chosenFunction.description }}</p>
        <p v-if="chosenPost?.description">{{ chosenPost.description }}</p>
        <p v-if="chosenSector?.description" class="sector">
          {{ chosenSector.name }} : {{ chosenSector.description }}
        </p>
        <p class="summary">
          {{ roadmap?.steps.length ?? 0 }} cours, dont
          {{ roadmap?.steps.filter((step) => step.essential).length ?? 0 }} essentiels<template
            v-if="targetGrade"
          >
            ; niveau visé : {{ targetGrade }}</template
          >.
        </p>
      </section>

      <div class="views" role="group" aria-label="Vue">
        <button
          type="button"
          :aria-pressed="view === 'roadmap'"
          :class="{ chosen: view === 'roadmap' }"
          @click="view = 'roadmap'"
        >
          Feuille de route
        </button>
        <button
          type="button"
          :aria-pressed="view === 'graph'"
          :class="{ chosen: view === 'graph' }"
          @click="view = 'graph'"
        >
          Graphe
        </button>
      </div>

      <ul class="legend" aria-label="Domaines">
        <li v-for="subject in legend" :key="subject.id">
          <span class="swatch" :style="{ background: colourOf(subject.id) }"></span
          >{{ subject.name }}
        </li>
        <li><span class="swatch essential-swatch"></span>cours essentiel</li>
      </ul>

      <section
        class="roadmap"
        :class="{ hidden: view !== 'roadmap' }"
        aria-label="Feuille de route"
      >
        <div v-for="group in groups" :key="String(group.rank)" class="grade-group">
          <h3>{{ gradeName(group.rank) }}</h3>
          <ol :start="group.start">
            <li
              v-for="step in group.steps"
              :key="step.id"
              :class="{ essential: step.essential }"
              :style="{ '--subject-colour': colourOf(step.subject) }"
            >
              <RouterLink :to="courseRoute(step.id)">{{ step.title }}</RouterLink>
              <span v-if="step.essential" class="tag">essentiel</span>
            </li>
          </ol>
        </div>
        <div v-if="roadmap?.upcoming.length" class="grade-group upcoming">
          <h3>À venir</h3>
          <ul>
            <li v-for="name in roadmap.upcoming" :key="name">{{ name }}</li>
          </ul>
        </div>
      </section>

      <section class="graph" :class="{ hidden: view !== 'graph' }" aria-label="Graphe en couches">
        <svg
          :viewBox="`0 0 ${GRAPH.width} ${graph.height}`"
          :aria-label="`Cours utiles au métier ${job}, par classe, reliés par leurs prérequis`"
        >
          <g class="rows">
            <text v-for="row in graph.rows" :key="String(row.rank)" x="4" :y="row.y + 4">
              {{ gradeName(row.rank) }}
            </text>
          </g>
          <path
            v-for="link in prerequisiteLinks"
            :key="link.key"
            :d="link.path"
            class="prerequisite"
            :style="{ stroke: link.colour }"
          />
          <path v-for="link in jobLinks" :key="link.key" :d="link.path" class="to-job" />
          <a
            v-for="node in graph.nodes"
            :key="node.id"
            :href="router.resolve(courseRoute(node.id)).href"
            class="node"
            :class="{ essential: stepById.get(node.id)?.essential }"
            :style="{ '--subject-colour': colourOf(stepById.get(node.id)?.subject ?? '') }"
            @click="openCourse($event, node.id)"
          >
            <title>{{ stepById.get(node.id)?.title }}</title>
            <rect
              :x="node.x - node.width / 2"
              :y="node.y - NODE_HEIGHT / 2"
              :width="node.width"
              :height="NODE_HEIGHT"
              rx="8"
            />
            <text :x="node.x" :y="node.y + 4.5">
              {{ shortTitle(stepById.get(node.id)?.title ?? '', node.width) }}
            </text>
          </a>
          <g class="job-node">
            <rect
              :x="jobCentre.x - JOB_WIDTH / 2"
              :y="jobCentre.y - NODE_HEIGHT / 2"
              :width="JOB_WIDTH"
              :height="NODE_HEIGHT"
              rx="18"
            />
            <text :x="jobCentre.x" :y="jobCentre.y + 5">{{ shortTitle(job, JOB_WIDTH) }}</text>
          </g>
        </svg>
        <p v-if="roadmap?.upcoming.length" class="upcoming-line">
          À venir : {{ roadmap.upcoming.join(' ; ') }}
        </p>
      </section>

      <section v-if="sheetGroups.length > 0" class="sheets" aria-labelledby="career-sheets">
        <h2 id="career-sheets">Fiches de révision</h2>
        <div v-for="group in sheetGroups" :key="group.name" class="grade-group">
          <h3>{{ group.name }}</h3>
          <ul>
            <li
              v-for="sheet in group.sheets"
              :key="sheet.id"
              :style="{ '--subject-colour': colourOf(sheet.subject) }"
            >
              <RouterLink :to="courseRoute(sheet.id)">{{ sheet.title }}</RouterLink>
              <span class="tag">{{ subjectName(sheet.subject) }}</span>
            </li>
          </ul>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.careers-page {
  max-width: 64rem;
  margin: 0 auto;
  padding: 1rem;
}

.tab-intro {
  color: var(--color-muted);
}

.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem;
  margin: 1.5rem 0;
}

.choices label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.choice-name {
  color: var(--color-green);
  font-size: 0.85rem;
}

select {
  min-height: 2.5rem;
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.job {
  padding: 1rem 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-surface);
}

.job p {
  margin: 0.3rem 0 0;
}

.job-name {
  margin: 0;
  font-size: 1.2rem;
}

.sector,
.summary {
  color: var(--color-muted);
  font-size: 0.92rem;
}

.views {
  display: inline-flex;
  margin: 1.25rem 0 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  overflow: hidden;
}

.views button {
  padding: 0.45rem 1rem;
  border: 0;
  background: transparent;
  color: var(--color-muted);
  font: inherit;
  cursor: pointer;
}

.views button.chosen {
  background: linear-gradient(90deg, var(--color-glow-accent), var(--color-glow-violet));
  color: var(--color-text);
  font-weight: 600;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
  margin: 0 0 1rem;
  padding: 0;
  color: var(--color-muted);
  font-size: 0.88rem;
  list-style: none;
}

.swatch {
  display: inline-block;
  width: 0.8rem;
  height: 0.8rem;
  margin-right: 0.35rem;
  border-radius: 0.2rem;
  vertical-align: -0.1rem;
}

.essential-swatch {
  border: 2px solid var(--color-text);
}

.hidden {
  display: none;
}

.grade-group h3 {
  margin: 1.25rem 0 0.4rem;
  color: var(--color-accent);
  font-size: 0.95rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.grade-group ol,
.grade-group ul {
  margin: 0;
  padding-left: 2rem;
}

.grade-group li {
  margin: 0.3rem 0;
  padding-left: 0.5rem;
  border-left: 4px solid var(--subject-colour, var(--color-border));
}

.grade-group li a {
  color: var(--color-text);
  text-decoration: none;
}

.grade-group li a:hover {
  color: var(--color-accent);
}

.grade-group li.essential a {
  font-weight: 700;
}

.tag {
  margin-left: 0.5rem;
  padding: 0 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-muted);
  font-size: 0.75rem;
}

.upcoming li {
  border-left-style: dashed;
  color: var(--color-muted);
}

.graph svg {
  display: block;
  width: 100%;
  height: auto;
  font-family: var(--font-body, inherit);
}

.rows text {
  fill: var(--color-muted);
  font-size: 12px;
}

.prerequisite {
  fill: none;
  stroke-opacity: 0.5;
  stroke-width: 1.5;
}

.to-job {
  fill: none;
  stroke: var(--color-violet);
  stroke-opacity: 0.6;
  stroke-width: 2;
}

.node rect {
  fill: var(--color-surface);
  stroke: var(--subject-colour);
  stroke-width: 1.4;
}

.node.essential rect {
  stroke-width: 2.6;
}

.node text {
  fill: var(--color-text);
  font-size: 12px;
  text-anchor: middle;
}

.node.essential text {
  font-weight: 700;
}

.node:hover rect,
.node:focus-visible rect {
  fill: var(--color-glow-accent);
}

.node:focus-visible {
  outline: none;
}

.job-node rect {
  fill: var(--color-glow-violet);
  stroke: var(--color-violet);
  stroke-width: 2;
}

.job-node text {
  fill: var(--color-text);
  font-size: 15px;
  font-weight: 800;
  text-anchor: middle;
}

.upcoming-line {
  color: var(--color-muted);
  font-size: 0.9rem;
}

.sheets h2 {
  margin: 2rem 0 0;
  font-size: 1.2rem;
}

/* On paper, the roadmap only: it reads in order and fits the page. */
@media print {
  .choices,
  .views,
  .graph {
    display: none;
  }

  .roadmap.hidden {
    display: block;
  }
}
</style>
