<script setup lang="ts">
/**
 * The documents of a phase on a thread, in the order they are written, as the
 * courses of a chapter; beside them, the decision that opens the next phase.
 * The dot of a document is a box to tick, its name opens its sheet.
 */
import { computed } from 'vue'
import type { DocumentLine, PhaseView } from '../application/projectView.ts'
import type { Actor, DocumentRole } from '../domain/documentMap.ts'

const props = defineProps<{
  phase: PhaseView
  actors: ReadonlyMap<string, Actor>
  done: ReadonlySet<string>
  /** The actor chosen in the filters. */
  actor?: string
}>()
defineEmits<{ open: [id: string]; toggle: [id: string]; gate: [] }>()

const ROLES: Readonly<Record<DocumentRole, string>> = {
  author: 'écrit',
  approver: 'valide',
  contributor: 'contribue',
  recipient: 'reçoit',
}
const actorName = (id: string) => props.actors.get(id)?.name ?? id
const noteOf = ({ document, roles }: DocumentLine) =>
  props.actor && roles.length > 0
    ? `${actorName(props.actor)} : ${roles.map((role) => ROLES[role]).join(', ')}`
    : `Écrit par : ${actorName(document.author)}. Validé par : ${actorName(document.approver)}.`
const doneCount = computed(
  () => props.phase.shown.filter((line) => props.done.has(line.document.id)).length,
)
const plural = (count: number) => (count > 1 ? 's' : '')
</script>

<template>
  <section :id="`etape-${phase.id}`" class="phase" :aria-labelledby="`etape-${phase.id}-nom`">
    <div class="phase-side">
      <h2 :id="`etape-${phase.id}-nom`">{{ phase.name }}</h2>
      <p class="phase-facts">
        {{ phase.shown.length }} document{{ plural(phase.shown.length)
        }}<template v-if="doneCount > 0">, {{ doneCount }} fait{{ plural(doneCount) }}</template>
      </p>
      <button type="button" class="gate" @click="$emit('gate')">
        <span class="gate-purpose">Pour passer à la suite</span>
        <span class="gate-name">{{ phase.gate.name }}</span>
        <span class="gate-purpose">Décide : {{ actorName(phase.gate.decider) }}</span>
      </button>
    </div>
    <ul class="thread">
      <li
        v-for="line in phase.shown"
        :key="line.document.id"
        class="document"
        :class="{ done: done.has(line.document.id) }"
      >
        <label class="tick">
          <input
            type="checkbox"
            :checked="done.has(line.document.id)"
            :aria-label="`${line.document.title} : fait`"
            @change="$emit('toggle', line.document.id)"
          />
        </label>
        <button type="button" class="open" @click="$emit('open', line.document.id)">
          <span class="document-title"
            >{{ line.document.title
            }}<template v-if="line.decisive"
              >{{ '\u00A0' }}<span class="star" aria-hidden="true">★</span
              ><span class="visually-hidden"> décisif</span></template
            ></span
          >
          <span class="document-purpose">{{ line.document.purpose }}</span>
          <span class="document-note">{{ noteOf(line) }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.phase {
  padding-top: 1.5rem;
  scroll-margin-top: var(--header-height, 0px);
}

h2 {
  margin: 0;
  font-size: 1.75rem;
  letter-spacing: -0.015em;
  line-height: 1.15;
}

.phase-facts {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
}

.gate {
  display: grid;
  box-sizing: border-box;
  width: 100%;
  margin: 1rem 0 1.25rem;
  padding: 0.75rem 1rem;
  border: 0;
  border-left: 8px solid var(--color-yellow);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  line-height: 1.45;
  text-align: start;
  cursor: pointer;
}

.gate-name {
  font-weight: 650;
}

.gate:hover .gate-name,
.open:hover .document-title {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.gate-purpose,
.document-note {
  color: var(--color-muted);
  font-size: 0.9375rem;
}

.thread {
  margin: 0;
  padding: 0;
  list-style: none;
}

.document {
  position: relative;
  display: flex;
}

/* The line behind the dots, as in a chapter. */
.document::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(1.375rem - 3px);
  width: 6px;
  background: color-mix(in srgb, var(--color-accent) 32%, var(--color-background));
  content: '';
}

.document:first-child::before {
  top: 1.375rem;
}

.document:last-child::before {
  bottom: calc(100% - 1.375rem);
}

.document:only-child::before {
  display: none;
}

.tick {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  cursor: pointer;
}

.tick input {
  appearance: none;
  box-sizing: border-box;
  width: 1.375rem;
  height: 1.375rem;
  margin: 0;
  border: 4px solid var(--color-accent);
  border-radius: 50%;
  background: var(--color-background);
  cursor: pointer;
}

.tick input:hover {
  border-color: var(--color-green);
}

.tick input:checked {
  border-color: var(--color-green);
  background: var(--color-green);
}

.open {
  display: grid;
  flex: 1;
  min-width: 0;
  padding: 0.5rem 0 1.125rem 0.375rem;
  border: 0;
  background: none;
  color: var(--color-text);
  font: inherit;
  line-height: 1.45;
  text-align: start;
  cursor: pointer;
}

.document-title {
  font-weight: 650;
}

.star {
  color: var(--color-yellow);
}

@media (forced-colors: active) {
  .tick input {
    appearance: auto;
  }
}

/* The decision stays in sight while the documents scroll by. */
@media (min-width: 64rem) {
  .phase {
    display: grid;
    grid-template-columns: minmax(16rem, 20rem) minmax(0, 1fr);
    column-gap: clamp(2rem, 4vw, 3.5rem);
    align-items: start;
  }

  .phase-side {
    position: sticky;
    top: calc(var(--header-height, 0px) + 1.5rem);
  }
}
</style>
