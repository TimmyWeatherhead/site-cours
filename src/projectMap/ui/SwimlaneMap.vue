<script setup lang="ts">
/**
 * The map « qui écrit quoi », always as wide as its place: one row per actor
 * and one column per phase where the eight phases fit; otherwise the phases
 * one above the other, to unfold, each with its actors. Each document is in the row of
 * the actor who writes it. A line follows the main thread, or the exchanges
 * of the chosen document.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import {
  documentSheet,
  type ActorGroupRows,
  type DocumentLine,
  type ProjectView,
} from '../application/projectView.ts'
import { rolesOf, type Actor, type DocumentRole } from '../domain/documentMap.ts'
import { groupColour } from './groupColours.ts'
import LaneCell from './LaneCell.vue'
import LaneName from './LaneName.vue'
import { wirePath, type Box } from './wires.ts'

const props = defineProps<{
  view: ProjectView
  groups: readonly ActorGroupRows[]
  actors: ReadonlyMap<string, Actor>
  mainThread: readonly string[]
  done: ReadonlySet<string>
  /** Only the numbers, so that the whole map holds on one screen. */
  overview: boolean
  /** What the visitor looks at: the documents to keep bright, or everything. */
  related: ReadonlySet<string> | undefined
  selected?: string
  gate?: string
  actor?: string
}>()
defineEmits<{ open: [id: string]; gate: [phase: string]; actor: [id: string] }>()

const ROLES: Readonly<Record<DocumentRole, string>> = {
  author: 'rédige',
  approver: 'valide',
  contributor: 'contribue',
  recipient: 'reçoit',
}

const paper = useTemplateRef<HTMLElement>('paper')
const auroraId = useId()

const sheet = computed(() =>
  props.selected ? documentSheet(props.view, props.selected) : undefined,
)
/** What the actor does here: with the chosen document, or at the chosen gate. */
function badge(actor: string): string {
  if (sheet.value) {
    return rolesOf(sheet.value.line.document, actor)
      .map((role) => ROLES[role])
      .join(', ')
  }
  const decides = props.view.phases.some(
    ({ id, gate }) => id === props.gate && gate.decider === actor,
  )
  return decides ? 'décide' : ''
}
const gatePassed = (evidence: readonly DocumentLine[]) =>
  evidence.length > 0 && evidence.every((line) => props.done.has(line.document.id))

// --- side by side or one above the other
/** Below this width in pixels, eight columns would cut the words. */
const COLUMNS_WIDTH = 960
const stacked = ref(false)
const cellRows = computed(() =>
  props.view.phases.map((phase, index) => ({
    phase,
    rows: props.groups.flatMap(({ group, rows }) =>
      rows.flatMap(({ actor, cells }) => {
        const cell = cells[index]
        const used = cell && cell.writes.length + cell.approves.length + cell.helps.length > 0
        return used ? [{ group, actor, cell }] : []
      }),
    ),
  })),
)
const phaseColour = (index: number) => ({
  '--at': `${(100 * index) / Math.max(1, props.view.phases.length - 1)}%`,
})
/** The phases unfolded one above the other: at first the one with work left. */
const openPhases = ref<ReadonlySet<string>>(new Set())
const countDone = (lines: readonly DocumentLine[]) =>
  lines.filter((line) => props.done.has(line.document.id)).length
watch(
  () => props.view.scope,
  () => {
    const { phases } = props.view
    const current = phases.find(({ all }) => countDone(all) < all.length) ?? phases[0]
    openPhases.value = new Set(current ? [current.id] : [])
  },
  { immediate: true },
)
/** The open document and what the filters keep are never left in a folded phase. */
watch(
  [() => props.selected, () => props.related],
  () => {
    const shown = props.view.phases.filter(({ all }) =>
      all.some(({ document }) =>
        props.selected ? document.id === props.selected : props.related?.has(document.id),
      ),
    )
    openPhases.value = new Set([...openPhases.value, ...shown.map(({ id }) => id)])
  },
  { immediate: true },
)
const allOpen = computed(() => props.view.phases.every(({ id }) => openPhases.value.has(id)))
function togglePhase(id: string) {
  const next = new Set(openPhases.value)
  if (!next.delete(id)) next.add(id)
  openPhases.value = next
}
function toggleAll() {
  openPhases.value = new Set(allOpen.value ? [] : props.view.phases.map(({ id }) => id))
}
const selectedDocument = computed(() => (props.selected ? { selected: props.selected } : {}))

// --- the lines, drawn once the documents have their place
interface Wire {
  readonly key: string
  readonly kind: 'thread' | 'input' | 'use'
  readonly path: string
}
const wires = shallowRef<readonly Wire[]>([])
const size = shallowRef({ width: 0, height: 0 })

const links = computed(() => {
  if (sheet.value) {
    const { line, inputs, uses } = sheet.value
    return [
      ...inputs.map((input) => ({ kind: 'input' as const, from: input, to: line })),
      ...uses.map((use) => ({ kind: 'use' as const, from: line, to: use })),
    ].map(({ kind, from, to }) => ({ kind, from: from.document.id, to: to.document.id }))
  }
  if (props.related) return []
  const here = props.mainThread.filter((id) =>
    props.view.lines.some((line) => line.document.id === id),
  )
  return here.slice(1).map((to, index) => ({
    kind: 'thread' as const,
    from: here[index] ?? to,
    to,
  }))
})

function draw() {
  const origin = paper.value?.getBoundingClientRect()
  if (!paper.value || !origin) return
  const boxes = new Map<string, Box>()
  for (const element of paper.value.querySelectorAll<HTMLElement>('.document')) {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    boxes.set(element.dataset.document ?? '', {
      left: left - origin.left,
      right: right - origin.left,
      top: top - origin.top,
      bottom: bottom - origin.top,
    })
  }
  size.value = { width: origin.width, height: origin.height }
  wires.value = links.value.flatMap(({ kind, from, to }, index) => {
    const start = boxes.get(from)
    const end = boxes.get(to)
    return start && end
      ? [{ key: `${kind}:${from}:${to}`, kind, path: wirePath(start, end, index) }]
      : []
  })
}

/** A place without width is not laid out yet: the columns stay. */
function fit() {
  const width = paper.value?.clientWidth ?? 0
  stacked.value = width > 0 && width < COLUMNS_WIDTH
  void nextTick(draw)
}

let observer: ResizeObserver | undefined
onMounted(() => {
  fit()
  if (typeof ResizeObserver === 'undefined' || !paper.value) return
  observer = new ResizeObserver(fit)
  observer.observe(paper.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch([links, openPhases, () => props.overview], draw, { flush: 'post' })
/** The chosen document may be out of sight: a neighbour, or the one of a shared address. */
function showSelected() {
  if (!props.selected) return
  paper.value
    ?.querySelector(`[data-document="${props.selected}"]`)
    ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}
onMounted(() => nextTick(showSelected))
watch(() => props.selected, showSelected, { flush: 'post' })
</script>

<template>
  <div class="swimlanes">
    <button v-if="stacked" type="button" class="all" @click="toggleAll">
      {{ allOpen ? 'Tout replier' : 'Tout déplier' }}
    </button>
    <div ref="paper" class="paper">
      <table v-if="!stacked" class="columns">
        <thead>
          <tr class="phases">
            <td class="lane"></td>
            <th
              v-for="(phase, index) in view.phases"
              :key="phase.id"
              scope="col"
              :style="phaseColour(index)"
            >
              <span class="phase">{{ phase.name }}</span>
            </th>
          </tr>
          <tr class="gates">
            <th scope="row" class="lane"><span class="gate-label">Jalon de sortie</span></th>
            <td
              v-for="phase in view.phases"
              :key="phase.id"
              class="gate"
              :class="{ chosen: phase.id === gate, passed: gatePassed(phase.gate.evidence) }"
            >
              <button type="button" @click="$emit('gate', phase.id)">
                {{ phase.gate.name }}
                <small>décide : {{ actors.get(phase.gate.decider)?.name }}</small>
              </button>
            </td>
          </tr>
        </thead>
        <tbody
          v-for="{ group, rows } in groups"
          :key="group.id"
          :style="{ '--group-colour': groupColour(group.id) }"
        >
          <tr class="team">
            <th :colspan="view.phases.length + 1" scope="rowgroup">
              {{ group.name }} <span class="team-role">{{ group.role }}</span>
            </th>
          </tr>
          <tr v-for="row in rows" :key="row.actor.id" class="row">
            <th scope="row" class="lane actor" :class="{ chosen: row.actor.id === actor }">
              <LaneName
                :actor="row.actor"
                :chosen="row.actor.id === actor"
                :badge="badge(row.actor.id)"
                @choose="$emit('actor', row.actor.id)"
              />
            </th>
            <td v-for="(cell, index) in row.cells" :key="view.phases[index]?.id">
              <LaneCell
                :cell="cell"
                :done="done"
                :overview="overview"
                :related="related"
                v-bind="selectedDocument"
                @open="$emit('open', $event)"
              />
            </td>
          </tr>
        </tbody>
      </table>
      <table v-else class="stacked">
        <colgroup>
          <col class="lane-column" />
          <col />
        </colgroup>
        <tbody
          v-for="({ phase, rows }, index) in cellRows"
          :key="phase.id"
          :style="phaseColour(index)"
        >
          <tr class="phases">
            <th colspan="2" scope="rowgroup">
              <button
                type="button"
                class="phase"
                :aria-expanded="openPhases.has(phase.id)"
                @click="togglePhase(phase.id)"
              >
                <span class="phase-name">{{ phase.name }}</span>
                <span class="count"
                  >{{ countDone(phase.all) }}/{{ phase.all.length
                  }}<span class="sr-only"> faits</span></span
                >
                <span class="chevron" aria-hidden="true">⌄</span>
              </button>
            </th>
          </tr>
          <tr
            v-for="row in openPhases.has(phase.id) ? rows : []"
            :key="row.actor.id"
            class="row"
            :style="{ '--group-colour': groupColour(row.group.id) }"
          >
            <th scope="row" class="lane actor" :class="{ chosen: row.actor.id === actor }">
              <LaneName
                :actor="row.actor"
                :chosen="row.actor.id === actor"
                :badge="badge(row.actor.id)"
                @choose="$emit('actor', row.actor.id)"
              />
            </th>
            <td>
              <LaneCell
                :cell="row.cell"
                :done="done"
                :overview="overview"
                :related="related"
                v-bind="selectedDocument"
                @open="$emit('open', $event)"
              />
            </td>
          </tr>
          <tr v-if="openPhases.has(phase.id)" class="gates">
            <th scope="row" class="lane"><span class="gate-label">Jalon de sortie</span></th>
            <td
              class="gate"
              :class="{ chosen: phase.id === gate, passed: gatePassed(phase.gate.evidence) }"
            >
              <button type="button" @click="$emit('gate', phase.id)">
                {{ phase.gate.name }}
                <small>décide : {{ actors.get(phase.gate.decider)?.name }}</small>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <svg
        class="wires"
        :class="{ front: sheet }"
        :width="size.width"
        :height="size.height"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            :id="auroraId"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            :x2="size.width"
            y2="0"
          >
            <stop class="aurora-start" />
            <stop class="aurora-end" offset="1" />
          </linearGradient>
          <marker
            v-for="kind in ['thread', 'input', 'use']"
            :id="`${auroraId}-${kind}`"
            :key="kind"
            :class="kind"
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path d="M0,0L8,4L0,8z" />
          </marker>
        </defs>
        <g v-for="wire in wires" :key="wire.key" class="wire" :class="wire.kind">
          <path
            v-if="wire.kind === 'thread'"
            class="halo"
            :d="wire.path"
            :stroke="`url(#${auroraId})`"
          />
          <path
            :d="wire.path"
            :stroke="wire.kind === 'thread' ? `url(#${auroraId})` : undefined"
            :marker-end="`url(#${auroraId}-${wire.kind})`"
          />
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.swimlanes {
  container: lanes / inline-size;
}

.paper {
  position: relative;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  font-size: 0.8rem;
  line-height: 1.25;
}

.columns {
  border-top: 2px solid var(--color-accent);
}

th,
td {
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

.chosen {
  outline: 3px solid var(--color-text);
  outline-offset: -3px;
}

.lane-column {
  width: 6.5rem;
}

.lane {
  box-sizing: border-box;
  width: 6rem;
  padding: 0.4rem;
}

.gate-label {
  font-size: 0.82rem;
  font-weight: 700;
}

.phases th {
  padding: 0;
}

/* The phases follow one another as arrows, from blue to violet. */
.phase {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  background: color-mix(in oklab, var(--color-accent), var(--color-violet) var(--at));
  color: var(--color-background);
  font-weight: 800;
}

.columns .phase {
  min-height: 4.2rem;
  margin-right: -0.45rem;
  padding: 0.4rem 0.8rem 0.4rem 1.1rem;
  clip-path: polygon(
    0 0,
    calc(100% - 0.7rem) 0,
    100% 50%,
    calc(100% - 0.7rem) 100%,
    0 100%,
    0.7rem 50%
  );
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}

.columns .phases th:last-child .phase {
  margin-right: 0;
}

.all {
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

/* One above the other, the arrows point down, over the lines. */
.stacked .phases th {
  border: 0;
}

.stacked .phase {
  position: relative;
  z-index: 2;
  gap: 0.6rem;
  width: 100%;
  min-height: 3.6rem;
  padding: 0.7rem 1rem 1.1rem;
  border: 0;
  clip-path: polygon(
    0 0,
    50% 0.6rem,
    100% 0,
    100% calc(100% - 0.6rem),
    50% 100%,
    0 calc(100% - 0.6rem)
  );
  font: inherit;
  font-size: 1.05rem;
  font-weight: 800;
  text-align: left;
  cursor: pointer;
}

.phase-name {
  flex: 1;
}

.count {
  font-family: var(--font-code);
  font-size: 0.88rem;
}

.chevron {
  transition: transform 0.2s;
}

[aria-expanded='true'] .chevron {
  transform: rotate(180deg);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.gate {
  position: relative;
  padding: 0;
  background: var(--color-surface);
}

.columns .gate {
  border-right: 3px solid var(--color-violet);
}

.gate::after {
  position: absolute;
  z-index: 3;
  box-sizing: border-box;
  width: 1.05rem;
  height: 1.05rem;
  border: 2px solid var(--color-background);
  background: var(--color-yellow);
  content: '';
  transform: rotate(45deg);
}

.columns .gate::after {
  top: -0.5rem;
  right: -0.6rem;
}

.columns .gate:last-child::after {
  right: 0;
}

.stacked .gate::after {
  top: calc(50% - 0.5rem);
  right: 0.9rem;
}

.gate.passed::after {
  background: var(--color-green);
}

.gate button {
  position: relative;
  z-index: 2;
  box-sizing: border-box;
  width: 100%;
  min-height: 3.5rem;
  padding: 0.4rem 0.75rem 0.4rem 0.55rem;
  border: 0;
  background: var(--color-surface);
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.stacked .gate button {
  padding: 0.5rem 3rem 0.5rem 1.35rem;
  font-size: 0.92rem;
}

.gate small {
  display: block;
  color: var(--color-muted);
  font-size: inherit;
  font-weight: 400;
}

.gate button:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.team th {
  padding: 0.6rem 0.5rem;
  font-size: 0.88rem;
}

.team-role {
  margin-left: 0.4rem;
  color: var(--color-muted);
  font-weight: 400;
}

.actor {
  background: color-mix(in srgb, var(--group-colour) 20%, var(--color-background));
}

/* The room on the left is for the lines. */
.row td {
  padding: 0.5rem 0.3rem 0.5rem 1.2rem;
  background: color-mix(in srgb, var(--group-colour) 4%, var(--color-background));
}

.columns .row td {
  border-right: 1px dashed var(--color-border);
}

.stacked .row td {
  padding: 0.7rem 0.6rem 0.7rem 1.35rem;
  font-size: 0.92rem;
}

.wires {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  pointer-events: none;
}

.wires.front {
  z-index: 4;
}

.wire path {
  fill: none;
  stroke-width: 2.4;
}

.wire.thread path {
  stroke-width: 3.6;
}

.wire.thread .halo {
  stroke-width: 9;
  opacity: 0.22;
}

.wire.input path {
  stroke: var(--color-accent);
}

.wire.use path {
  stroke: var(--color-orange);
}

marker.thread {
  fill: var(--color-violet);
}

marker.input {
  fill: var(--color-accent);
}

marker.use {
  fill: var(--color-orange);
}

.aurora-start {
  stop-color: var(--color-accent);
}

.aurora-end {
  stop-color: var(--color-violet);
}

@container lanes (min-width: 40rem) {
  .lane-column {
    width: 11rem;
  }

  .stacked .lane {
    padding-inline: 0.75rem;
  }
}

@container lanes (min-width: 82rem) {
  .columns .lane {
    width: 9rem;
    padding-inline: 0.6rem 0.4rem;
  }

  .columns .phase {
    min-height: 3.4rem;
    font-size: 0.92rem;
  }
}

/* A very wide screen: larger words rather than empty room. */
@container lanes (min-width: 100rem) {
  .columns {
    font-size: 0.92rem;
  }

  .columns .phase {
    font-size: 1.05rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chevron {
    transition: none;
  }
}
</style>
