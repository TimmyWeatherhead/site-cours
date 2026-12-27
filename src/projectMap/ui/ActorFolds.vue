<script setup lang="ts">
/** The documents by actor, in lists that unfold, with the sign and the colour of each one. */
import { computed, ref } from 'vue'
import type { ActorGroupRows, DocumentLine, ProjectView } from '../application/projectView.ts'
import type { Actor } from '../domain/documentMap.ts'
import ActorIcon from './ActorIcon.vue'
import DocumentRow from './DocumentRow.vue'
import { groupColour } from './groupColours.ts'

const props = defineProps<{
  view: ProjectView
  actorRows: readonly ActorGroupRows[]
  actors: ReadonlyMap<string, Actor>
  done: ReadonlySet<string>
  /** Everything left by the filters is shown, unfolded. */
  filtering: boolean
}>()
const emit = defineEmits<{ open: [id: string]; toggle: [id: string] }>()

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
const colourOf = (line: DocumentLine) => groupColour(props.actors.get(line.document.author)?.group)
const countDone = (lines: readonly DocumentLine[]) =>
  lines.filter((line) => props.done.has(line.document.id)).length

const openFolds = ref<ReadonlySet<string>>(new Set())
const actorFold = (id: string) => `actor:${id}`
const folds = computed(() =>
  groups.value.flatMap(({ rows }) => rows.map(({ actor }) => actorFold(actor.id))),
)
const allOpen = computed(() => folds.value.every((fold) => openFolds.value.has(fold)))
const isOpen = (fold: string) => props.filtering || openFolds.value.has(fold)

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
    <div>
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

.fold-item.actor h3 button {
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

.fold-name {
  flex: 1;
}

[aria-expanded='true'] .chevron {
  transform: rotate(180deg);
}

.documents {
  margin: 0;
  padding: 0;
  list-style: none;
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
