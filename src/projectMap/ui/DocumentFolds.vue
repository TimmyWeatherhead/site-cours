<script setup lang="ts">
/**
 * The documents in lists that unfold, for a phone: by actor, with the sign
 * and the colour of each one, or by phase, with the decision that closes it.
 */
import { computed, ref, watch } from 'vue'
import type { ActorGroupRows, DocumentLine, ProjectView } from '../application/projectView.ts'
import type { Actor, DocumentRole } from '../domain/documentMap.ts'
import ActorIcon from './ActorIcon.vue'
import DocumentRow from './DocumentRow.vue'
import { groupColour } from './groupColours.ts'

const props = defineProps<{
  layout: 'actor' | 'phase'
  view: ProjectView
  actorRows: readonly ActorGroupRows[]
  actors: ReadonlyMap<string, Actor>
  done: ReadonlySet<string>
  /** Everything left by the filters is shown, unfolded. */
  filtering: boolean
  /** The actor chosen in the filters. */
  actor?: string
}>()
const emit = defineEmits<{ open: [id: string]; toggle: [id: string] }>()

const ROLES: Readonly<Record<DocumentRole, string>> = {
  author: 'écrit',
  approver: 'valide',
  contributor: 'contribue',
  recipient: 'reçoit',
}

/** The rows of the map, all phases together. */
const groups = computed(() =>
  props.actorRows.map(({ group, rows }) => ({
    group,
    rows: rows.map(({ actor, cells }) => ({
      actor,
      writes: cells.flatMap((cell) => cell.writes),
      approves: cells.flatMap((cell) => cell.approves),
      helps: cells.flatMap((cell) => cell.helps),
    })),
  })),
)
const phaseNames = computed(() => new Map(props.view.phases.map(({ id, name }) => [id, name])))
const actorName = (id: string) => props.actors.get(id)?.name ?? id
const colourOf = (line: DocumentLine) => groupColour(props.actors.get(line.document.author)?.group)
const roleNote = (line: DocumentLine) =>
  props.actor && line.roles.length > 0
    ? `${actorName(props.actor)} : ${line.roles.map((role) => ROLES[role]).join(', ')}`
    : actorName(line.document.author)
const countDone = (lines: readonly DocumentLine[]) =>
  lines.filter((line) => props.done.has(line.document.id)).length

const openFolds = ref<ReadonlySet<string>>(new Set())
const phaseFold = (id: string) => `phase:${id}`
const actorFold = (id: string) => `actor:${id}`
const folds = computed(() =>
  props.layout === 'phase'
    ? props.view.phases.map((phase) => phaseFold(phase.id))
    : groups.value.flatMap(({ rows }) => rows.map(({ actor }) => actorFold(actor.id))),
)
const allOpen = computed(() => folds.value.every((fold) => openFolds.value.has(fold)))
const isOpen = (fold: string) => props.filtering || openFolds.value.has(fold)

/** Each kind of project opens on the first phase that still has something to do. */
watch(
  () => props.view.scope,
  () => {
    const { phases } = props.view
    const current = phases.find((phase) => countDone(phase.all) < phase.all.length) ?? phases[0]
    openFolds.value = new Set(current ? [phaseFold(current.id)] : [])
  },
  { immediate: true },
)
function toggleFold(fold: string) {
  const next = new Set(openFolds.value)
  if (!next.delete(fold)) next.add(fold)
  openFolds.value = next
}
function toggleAll() {
  openFolds.value = new Set(allOpen.value ? [] : folds.value)
}
</script>

<template>
  <div>
    <button v-if="!filtering" type="button" class="all" @click="toggleAll">
      {{ allOpen ? 'Tout replier' : 'Tout déplier' }}
    </button>
    <div v-if="layout === 'actor'">
      <section v-for="{ group, rows } in groups" :key="group.id" class="team">
        <h2>
          {{ group.name }} <span class="team-role">{{ group.role }}</span>
        </h2>
        <ul class="folds">
          <li
            v-for="{ actor, writes, approves, helps } in rows"
            :key="actor.id"
            class="fold-item actor"
            :style="{ '--group-colour': groupColour(group.id) }"
          >
            <h3>
              <button
                type="button"
                :aria-expanded="isOpen(actorFold(actor.id))"
                :aria-controls="`metier-${actor.id}`"
                :disabled="filtering"
                @click="toggleFold(actorFold(actor.id))"
              >
                <ActorIcon :actor="actor.id" />
                <span class="fold-name">{{ actor.name }}</span>
                <span v-if="writes.length > 0" class="fold-count"
                  >{{ countDone(writes) }}/{{ writes.length
                  }}<span class="sr-only"> faits</span></span
                >
                <span class="chevron" aria-hidden="true">⌄</span>
              </button>
            </h3>
            <div v-show="isOpen(actorFold(actor.id))" :id="`metier-${actor.id}`">
              <template
                v-for="part in [
                  { name: 'Écrit', lines: writes },
                  { name: 'Valide', lines: approves },
                  { name: 'Contribue', lines: helps },
                ]"
                :key="part.name"
              >
                <template v-if="part.lines.length > 0">
                  <p class="part">{{ part.name }}</p>
                  <ul class="documents">
                    <DocumentRow
                      v-for="line in part.lines"
                      :key="line.document.id"
                      :line="line"
                      :done="done.has(line.document.id)"
                      :note="phaseNames.get(line.document.phase) ?? ''"
                      :colour="colourOf(line)"
                      @toggle="emit('toggle', line.document.id)"
                      @open="emit('open', line.document.id)"
                    />
                  </ul>
                </template>
              </template>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <ol v-else class="folds">
      <li
        v-for="phase in view.phases"
        v-show="!filtering || phase.shown.length > 0"
        :key="phase.id"
        class="fold-item phase"
        :class="{ complete: countDone(phase.all) === phase.all.length }"
      >
        <h2>
          <button
            type="button"
            :aria-expanded="isOpen(phaseFold(phase.id))"
            :aria-controls="`phase-${phase.id}`"
            :disabled="filtering"
            @click="toggleFold(phaseFold(phase.id))"
          >
            <span class="phase-number">{{ phase.number }}</span>
            <span class="fold-name">{{ phase.name }}</span>
            <span class="fold-count"
              >{{ countDone(phase.all) }}/{{ phase.all.length
              }}<span class="sr-only"> faits</span></span
            >
            <span class="chevron" aria-hidden="true">⌄</span>
          </button>
        </h2>
        <div v-show="isOpen(phaseFold(phase.id))" :id="`phase-${phase.id}`">
          <ul class="documents">
            <DocumentRow
              v-for="line in phase.shown"
              :key="line.document.id"
              :line="line"
              :done="done.has(line.document.id)"
              :note="roleNote(line)"
              :colour="colourOf(line)"
              @toggle="emit('toggle', line.document.id)"
              @open="emit('open', line.document.id)"
            />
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
  </div>
</template>

<style scoped>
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

.folds {
  margin: 0;
  padding: 0;
  list-style: none;
}

.fold-item {
  margin-bottom: 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
}

.fold-item :is(h2, h3) {
  margin: 0;
  font-size: 1.05rem;
  line-height: 1.35;
}

.fold-item :is(h2, h3) button {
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

.fold-item :is(h2, h3) button:disabled {
  cursor: default;
}

.fold-item :is(h2, h3) button:disabled .chevron {
  visibility: hidden;
}

/* An actor: its sign and its name on the colour of its team. */
.fold-item.actor {
  border-left: 4px solid var(--group-colour);
  overflow: hidden;
}

.phase-number {
  color: var(--color-green);
}

.gate-sign {
  color: var(--color-yellow);
}

.fold-item.actor h3 button {
  border-radius: 0;
  background: color-mix(in srgb, var(--group-colour) 18%, var(--color-background));
}

.team h2 {
  margin: 1rem 0 0.5rem;
  font-size: 1rem;
}

.team-role {
  color: var(--color-muted);
  font-size: 0.87rem;
  font-weight: 400;
}

.part {
  margin: 0;
  padding: 0.6rem 0.9rem 0.35rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: 0.87rem;
}

.phase-number,
.fold-count {
  font-family: var(--font-code);
}

.fold-name {
  flex: 1;
}

.fold-count {
  font-family: var(--font-code);
}

.phase.complete .fold-count {
  color: var(--color-green);
}

[aria-expanded='true'] .chevron {
  transform: rotate(180deg);
}

.documents {
  margin: 0;
  padding: 0;
  list-style: none;
}

.who {
  color: var(--color-muted);
  font-size: 0.87rem;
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

.chevron {
  transition: transform 0.2s;
}

@media (min-width: 64rem) {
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
