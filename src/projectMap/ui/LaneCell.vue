<script setup lang="ts">
/** What an actor does in one phase: the documents they write, then the numbers they approve or help with. */
import { computed } from 'vue'
import type { ActorCell, DocumentLine } from '../application/projectView.ts'

const props = defineProps<{
  cell: ActorCell
  done: ReadonlySet<string>
  overview: boolean
  related: ReadonlySet<string> | undefined
  selected?: string
}>()
defineEmits<{ open: [id: string] }>()

const isDim = (line: DocumentLine) =>
  props.related !== undefined && !props.related.has(line.document.id)
const pills = computed(() =>
  [
    { verb: 'valide', lines: props.cell.approves },
    { verb: 'contribue', lines: props.cell.helps },
  ].filter(({ lines }) => lines.length > 0),
)
</script>

<template>
  <div class="cell" :class="{ overview }">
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
    <p v-for="pill in pills" :key="pill.verb" class="pills">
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
  </div>
</template>

<style scoped>
button {
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.chosen {
  outline: 3px solid var(--color-text);
  outline-offset: -3px;
}

/* One document per line in a column of the map; side by side where the cell is wide. */
.cell {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(12rem, 100%), 1fr));
  gap: 0.45rem 1.5rem;
  align-items: start;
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

.pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  margin: 0;
  color: var(--color-muted);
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

.pills {
  grid-column: 1 / -1;
}

/* The overview: the numbers only. */
.cell.overview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.overview .document {
  width: auto;
  min-height: 0;
  padding: 0;
}

.overview .number {
  min-width: 1.75rem;
  height: 1.75rem;
}

.overview :is(.title, .pills) {
  display: none;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

/* A narrow column: the number stands above the title, which takes the whole width. */
@container lanes (min-width: 60rem) and (max-width: 82rem) {
  .cell:not(.overview) .document {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .pills button {
    min-width: 1.6rem;
    height: 1.6rem;
  }
}
</style>
