<script setup lang="ts">
/**
 * The map « qui écrit quoi »: one row per actor, team by team, one column per
 * phase. Each document is in the row of the actor who writes it; the numbers
 * are the ones the actor approves or helps to write. A line follows the main
 * thread, or the exchanges of the chosen document.
 */
import { computed, onBeforeUnmount, onMounted, shallowRef, useId, useTemplateRef, watch } from 'vue'
import {
  documentSheet,
  type ActorGroupRows,
  type DocumentLine,
  type ProjectView,
} from '../application/projectView.ts'
import { rolesOf, type Actor, type DocumentRole } from '../domain/documentMap.ts'
import ActorIcon from './ActorIcon.vue'
import { groupColour } from './groupColours.ts'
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

const table = useTemplateRef<HTMLTableElement>('table')
const auroraId = useId()

const sheet = computed(() =>
  props.selected ? documentSheet(props.view, props.selected) : undefined,
)
const isDim = (line: DocumentLine) =>
  props.related !== undefined && !props.related.has(line.document.id)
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
const pills = (cell: ActorGroupRows['rows'][number]['cells'][number]) =>
  [
    { verb: 'valide', lines: cell.approves },
    { verb: 'contribue', lines: cell.helps },
  ].filter(({ lines }) => lines.length > 0)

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
  const origin = table.value?.getBoundingClientRect()
  if (!table.value || !origin) return
  const boxes = new Map<string, Box>()
  for (const element of table.value.querySelectorAll<HTMLElement>('.document')) {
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

let observer: ResizeObserver | undefined
onMounted(() => {
  draw()
  if (typeof ResizeObserver === 'undefined' || !table.value) return
  observer = new ResizeObserver(draw)
  observer.observe(table.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch([links, () => props.overview], draw, { flush: 'post' })
/** The chosen document may be out of sight: a neighbour, or the one of a shared address. */
function showSelected() {
  if (!props.selected) return
  table.value
    ?.querySelector(`[data-document="${props.selected}"]`)
    ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}
onMounted(showSelected)
watch(() => props.selected, showSelected, { flush: 'post' })
</script>

<template>
  <div class="swimlanes" role="region" aria-label="Carte : qui écrit quoi" tabindex="0">
    <div class="sheet-of-paper">
      <table ref="table" :class="{ overview }">
        <thead>
          <tr class="phases">
            <td class="lane"></td>
            <th
              v-for="(phase, index) in view.phases"
              :key="phase.id"
              scope="col"
              :style="{ '--at': `${(100 * index) / (view.phases.length - 1)}%` }"
            >
              <span class="phase">{{ phase.name }}</span>
            </th>
          </tr>
          <tr class="gates">
            <th scope="row" class="lane"><span class="lane-name">Jalon de sortie</span></th>
            <td
              v-for="phase in view.phases"
              :key="phase.id"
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
              <span class="team-name"
                >{{ group.name }} <span class="team-role">{{ group.role }}</span></span
              >
            </th>
          </tr>
          <tr v-for="row in rows" :key="row.actor.id" class="row">
            <th scope="row" class="lane actor" :class="{ chosen: row.actor.id === actor }">
              <button
                type="button"
                :aria-pressed="row.actor.id === actor"
                @click="$emit('actor', row.actor.id)"
              >
                <ActorIcon :actor="row.actor.id" />
                <span class="lane-name">{{ row.actor.name }}</span>
                <span v-if="badge(row.actor.id)" class="badge">{{ badge(row.actor.id) }}</span>
              </button>
            </th>
            <td v-for="(cell, index) in row.cells" :key="view.phases[index]?.id">
              <button
                v-for="line in cell.writes"
                :key="line.document.id"
                type="button"
                class="document"
                :class="{
                  dim: isDim(line),
                  chosen: line.document.id === selected,
                  done: done.has(line.document.id),
                }"
                :data-document="line.document.id"
                :title="line.document.title"
                @click="$emit('open', line.document.id)"
              >
                <span class="number" :class="line.document.assistant">{{ line.number }}</span>
                <span class="title"
                  >{{ line.document.title
                  }}<small v-if="line.document.deadline">{{ line.document.deadline }}</small></span
                >
                <span v-if="line.decisive" class="star"
                  ><span aria-hidden="true">★</span><span class="sr-only">décisif</span></span
                >
                <span v-if="done.has(line.document.id)" class="tick"
                  ><span aria-hidden="true">✓</span><span class="sr-only">fait</span></span
                >
              </button>
              <p v-for="pill in pills(cell)" :key="pill.verb" class="pills">
                {{ pill.verb }}
                <button
                  v-for="line in pill.lines"
                  :key="line.document.id"
                  type="button"
                  :class="{ dim: isDim(line), chosen: line.document.id === selected }"
                  :title="line.document.title"
                  :aria-label="`${line.number}, ${line.document.title}`"
                  @click="$emit('open', line.document.id)"
                >
                  {{ line.number }}
                </button>
              </p>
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
  overflow-x: auto;
  border-top: 2px solid var(--color-accent);
}

.sheet-of-paper {
  position: relative;
  min-width: 80rem;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  font-size: 0.8rem;
  line-height: 1.25;
}

th,
td {
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

button {
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

/* The names stay in sight while the phases slide sideways. */
.lane {
  position: sticky;
  left: 0;
  z-index: 5;
  box-sizing: border-box;
  width: 5.5rem;
  padding: 0.4rem;
  background: var(--color-background);
}

.lane-name {
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1.2;
}

/* The phases follow one another as arrows, from blue to violet. */
.phases th {
  padding: 0;
}

.phase {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  min-height: 3.4rem;
  margin-right: -0.45rem;
  padding: 0.4rem 0.9rem 0.4rem 1.25rem;
  background: color-mix(in oklab, var(--color-accent), var(--color-violet) var(--at));
  clip-path: polygon(
    0 0,
    calc(100% - 0.7rem) 0,
    100% 50%,
    calc(100% - 0.7rem) 100%,
    0 100%,
    0.7rem 50%
  );
  color: var(--color-background);
  font-size: 0.92rem;
  font-weight: 800;
}

.phases th:last-child .phase {
  margin-right: 0;
}

.gates td {
  position: relative;
  padding: 0;
  border-right: 3px solid var(--color-violet);
  background: var(--color-surface);
}

.gates td::after {
  position: absolute;
  top: -0.5rem;
  right: -0.6rem;
  z-index: 3;
  box-sizing: border-box;
  width: 1.05rem;
  height: 1.05rem;
  border: 2px solid var(--color-background);
  background: var(--color-yellow);
  content: '';
  transform: rotate(45deg);
}

.gates td:last-child::after {
  right: 0;
}

.gates td.passed::after {
  background: var(--color-green);
}

.gates button {
  box-sizing: border-box;
  width: 100%;
  min-height: 4rem;
  padding: 0.4rem 0.75rem 0.4rem 0.55rem;
  border: 0;
  background: transparent;
  font-weight: 600;
}

.gates small {
  display: block;
  color: var(--color-muted);
  font-size: inherit;
  font-weight: 400;
}

.gates button:hover,
.actor button:hover .lane-name {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.chosen {
  outline: 3px solid var(--color-text);
  outline-offset: -3px;
}

.team th {
  padding: 0.6rem 0.5rem;
  font-size: 0.88rem;
}

.team-name {
  position: sticky;
  left: 0.5rem;
}

.team-role {
  margin-left: 0.4rem;
  color: var(--color-muted);
  font-weight: 400;
}

.actor {
  background: color-mix(in srgb, var(--group-colour) 20%, var(--color-background));
}

.actor button {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: transparent;
}

.badge {
  padding: 0.05rem 0.35rem;
  border-radius: 0.2rem;
  background: var(--color-text);
  color: var(--color-background);
  font-size: 0.75rem;
  font-weight: 700;
}

.row td {
  padding: 0.45rem 0.35rem 0.45rem 1.25rem;
  border-right: 1px dashed var(--color-border);
  background: color-mix(in srgb, var(--group-colour) 4%, var(--color-background));
}

.document {
  position: relative;
  z-index: 2;
  display: flex;
  box-sizing: border-box;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.3rem 0.4rem;
  border: 1.5px solid var(--group-colour);
  border-radius: 0.35rem;
  background: color-mix(in srgb, var(--group-colour) 20%, var(--color-background));
  font-weight: 600;
  /* Kept clear of the names on the left and of the sheet at the bottom. */
  scroll-margin: 5rem 2rem 48vh 10rem;
}

.document + .document {
  margin-top: 0.45rem;
}

.document.chosen {
  outline-offset: 1px;
}

.title {
  min-width: 0;
  overflow-wrap: break-word;
  hyphens: auto;
}

.title small {
  display: block;
  font-size: inherit;
  font-weight: 400;
}

.dim {
  opacity: 0.25;
}

/* What an AI can do: write (full), prepare (outlined), check (dotted). */
.number {
  display: grid;
  flex: none;
  box-sizing: border-box;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.1rem;
  border: 1.5px solid var(--color-text);
  border-radius: 0.25rem;
  font-weight: 800;
}

.number.draft {
  background: var(--color-text);
  color: var(--color-background);
}

.number.check {
  border-width: 2px;
  border-style: dotted;
}

.star,
.tick {
  position: absolute;
  top: -0.55rem;
  display: grid;
  place-items: center;
  width: 1.2rem;
  height: 1.2rem;
  border-radius: 50%;
  background: var(--color-yellow);
  color: var(--color-background);
  font-size: 0.78rem;
  line-height: 1;
}

.star {
  left: -0.5rem;
}

.tick {
  right: -0.4rem;
  background: var(--color-green);
}

.pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  margin: 0;
  color: var(--color-muted);
}

:is(.document, .pills) + .pills {
  margin-top: 0.45rem;
}

.pills button {
  position: relative;
  z-index: 2;
  box-sizing: border-box;
  min-width: 1.75rem;
  height: 1.75rem;
  padding: 0 0.2rem;
  border: 1.5px solid var(--color-muted);
  border-radius: 999px;
  background: var(--color-background);
  color: var(--color-text);
  font-weight: 700;
  text-align: center;
}

.pills button:hover,
.document:hover {
  border-color: var(--color-text);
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

/* The overview: the numbers only. */
.overview .document {
  display: inline-flex;
  width: auto;
  min-height: 0;
  margin: 0.2rem 0.35rem 0.2rem 0;
  padding: 0;
}

.overview .number {
  min-width: 1.75rem;
  height: 1.75rem;
}

.overview :is(.title, .pills, small) {
  display: none;
}

.overview .row td {
  padding-block: 0.15rem;
}

.overview .gates button {
  min-height: 2.75rem;
}

.sheet-of-paper:has(.overview) {
  min-width: 48rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@media (min-width: 40rem) {
  .lane {
    width: 9rem;
    padding-inline: 0.6rem 0.4rem;
  }

  .lane-name {
    font-size: 0.88rem;
  }

  .actor button {
    flex-wrap: nowrap;
  }

  .actor button:has(.badge) {
    flex-wrap: wrap;
  }

  .actor .lane-name {
    flex: 1 1 4rem;
  }
}
</style>
