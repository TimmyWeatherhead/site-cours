<script setup lang="ts">
/** Every exchange, document by document: who writes, helps, approves and receives. */
import type { ProjectView } from '../application/projectView.ts'
import {
  rolesOf,
  type Actor,
  type DocumentRole,
  type ProjectDocument,
} from '../domain/documentMap.ts'

const props = defineProps<{ view: ProjectView; actors: readonly Actor[] }>()
defineEmits<{ open: [id: string] }>()

const MARKS: readonly { role: DocumentRole; letter: string; name: string }[] = [
  { role: 'author', letter: 'R', name: 'rédige' },
  { role: 'contributor', letter: 'C', name: 'contribue' },
  { role: 'approver', letter: 'V', name: 'valide' },
  { role: 'recipient', letter: 'I', name: 'reçoit' },
]
const marksOf = (document: ProjectDocument, actor: string) => {
  const roles = rolesOf(document, actor)
  return MARKS.filter((mark) => roles.includes(mark.role))
}
/** Whether the line that joins the first and the last actor crosses, starts or ends in a cell. */
function wire(document: ProjectDocument, column: number): string {
  const used = props.actors.flatMap((actor, index) =>
    rolesOf(document, actor.id).length > 0 ? [index] : [],
  )
  const first = used[0] ?? 0
  const last = used[used.length - 1] ?? 0
  if (first === last || column < first || column > last) return ''
  if (column === first) return 'wire from'
  return column === last ? 'wire to' : 'wire'
}
</script>

<template>
  <div>
    <p>Lis une ligne de gauche à droite : le trait relie tous ceux que le document touche.</p>
    <ul class="key">
      <li v-for="mark in MARKS" :key="mark.role">
        <span class="mark" :class="mark.role">{{ mark.letter }}</span> {{ mark.name }}
      </li>
    </ul>
    <div class="frame" role="region" aria-label="Tableau des échanges" tabindex="0">
      <table>
        <tbody v-for="phase in view.phases" :key="phase.id">
          <tr class="phase">
            <th scope="rowgroup" class="name">{{ phase.name }}</th>
            <th v-for="actor in actors" :key="actor.id" scope="col">
              <abbr :title="actor.name">{{ actor.shortName }}</abbr>
            </th>
          </tr>
          <tr v-for="{ document, number } in phase.all" :key="document.id">
            <th scope="row" class="name">
              <button type="button" @click="$emit('open', document.id)">
                {{ number }}. {{ document.title }}
              </button>
            </th>
            <td v-for="(actor, column) in actors" :key="actor.id" :class="wire(document, column)">
              <span class="marks">
                <abbr
                  v-for="mark in marksOf(document, actor.id)"
                  :key="mark.role"
                  class="mark"
                  :class="mark.role"
                  :title="mark.name"
                  >{{ mark.letter }}</abbr
                >
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.key {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.1rem;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}

.frame {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 74rem;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.85rem;
}

th,
td {
  height: 2.25rem;
  padding: 0.2rem 0.3rem;
  border-bottom: 1px solid var(--color-border);
  text-align: center;
}

abbr {
  text-decoration: none;
}

.phase th {
  border-bottom: 2px solid var(--color-violet);
  background: var(--color-surface);
  font-size: 0.8rem;
}

.name {
  position: sticky;
  left: 0;
  z-index: 3;
  box-sizing: border-box;
  width: 9.5rem;
  min-width: 9.5rem;
  background: var(--color-background);
  text-align: left;
}

.phase .name {
  font-size: 0.95rem;
}

.name button {
  min-height: 2.25rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.name button:hover {
  color: var(--color-accent);
}

.wire {
  background: linear-gradient(var(--color-muted), var(--color-muted)) center / 100% 2px no-repeat;
}

.wire.from {
  background-position: right center;
  background-size: 50% 2px;
}

.wire.to {
  background-position: left center;
  background-size: 50% 2px;
}

.marks {
  display: inline-flex;
  gap: 0.3rem;
}

.mark {
  display: inline-grid;
  box-sizing: border-box;
  place-items: center;
  min-width: 1.65rem;
  height: 1.65rem;
  border: 1.5px solid var(--color-text);
  border-radius: 999px;
  background: var(--color-background);
  font-weight: 800;
}

.mark.author {
  border-radius: 0.25rem;
  background: var(--color-text);
  color: var(--color-background);
}

.mark.approver {
  border-color: var(--color-violet);
  background: color-mix(in srgb, var(--color-violet) 24%, var(--color-background));
}

.mark.recipient {
  border-color: var(--color-muted);
  border-style: dotted;
  color: var(--color-muted);
}

@media (min-width: 40rem) {
  .name {
    width: 18rem;
    min-width: 18rem;
  }
}
</style>
