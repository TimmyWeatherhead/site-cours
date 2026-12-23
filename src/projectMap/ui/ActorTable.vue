<script setup lang="ts">
/**
 * « Qui écrit quoi » on a wide screen: one row per actor, one column per
 * phase, each document in the cell of the actor who writes it.
 */
import type { ActorRow, ProjectView } from '../application/projectView.ts'
import { groupColour } from './groupColours.ts'

defineProps<{ view: ProjectView; rows: readonly ActorRow[]; done: ReadonlySet<string> }>()
defineEmits<{ open: [id: string] }>()
</script>

<template>
  <div class="actor-table" role="region" aria-label="Qui écrit quoi, phase par phase" tabindex="0">
    <table>
      <thead>
        <tr>
          <th scope="col">Qui écrit</th>
          <th v-for="phase in view.phases" :key="phase.id" scope="col">
            <span class="phase-number">{{ phase.number }}</span> {{ phase.name }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.actor.id"
          :style="{ '--group-colour': groupColour(row.actor.group) }"
        >
          <th scope="row">{{ row.actor.name }}</th>
          <td v-for="(cell, index) in row.cells" :key="view.phases[index]?.id">
            <button
              v-for="line in cell"
              :key="line.document.id"
              type="button"
              class="chip"
              :class="{ done: done.has(line.document.id), decisive: line.decisive }"
              @click="$emit('open', line.document.id)"
            >
              <span class="chip-number"
                >{{ line.number
                }}<template v-if="line.decisive"
                  >{{ ' ' }} <span aria-hidden="true">★</span
                  ><span class="sr-only">décisif</span></template
                ><template v-if="done.has(line.document.id)"
                  >{{ ' ' }} <span aria-hidden="true">✓</span
                  ><span class="sr-only">fait</span></template
                ></span
              >
              {{ line.document.title }}
            </button>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">◆ Décision</th>
          <td v-for="phase in view.phases" :key="phase.id" class="gate">{{ phase.gate.name }}</td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<style scoped>
.actor-table {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
}

table {
  width: 100%;
  min-width: 66rem;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 0.8rem;
  line-height: 1.35;
}

th,
td {
  padding: 0.35rem;
  border: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
  overflow-wrap: break-word;
  hyphens: auto;
}

thead th {
  background: var(--color-surface);
}

tbody th {
  border-left: 4px solid var(--group-colour);
}

.phase-number {
  color: var(--color-green);
  font-family: var(--font-code);
}

.chip {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: 0.3rem 0.4rem;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--group-colour);
  border-radius: 0.35rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  overflow-wrap: break-word;
  hyphens: auto;
  cursor: pointer;
}

.chip + .chip {
  margin-top: 0.35rem;
}

.chip:hover {
  border-color: var(--group-colour);
}

.chip.decisive {
  font-weight: 650;
}

.chip.done {
  background: transparent;
  color: var(--color-muted);
}

.chip-number {
  display: block;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.72rem;
  font-weight: 400;
}

.chip.decisive .chip-number {
  color: var(--color-yellow);
}

.gate {
  color: var(--color-muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
