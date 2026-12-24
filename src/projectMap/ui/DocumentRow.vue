<script setup lang="ts">
/** One document in a list: a box to tick when it is done, and its name, which opens its sheet. */
import type { DocumentLine } from '../application/projectView.ts'

defineProps<{
  line: DocumentLine
  done: boolean
  /** Said under the title: who writes it, or in which phase. */
  note: string
  /** Colour of the team that writes it. */
  colour: string
}>()
defineEmits<{ toggle: []; open: [] }>()
</script>

<template>
  <li class="document" :class="{ done }" :style="{ '--group-colour': colour }">
    <label class="tick">
      <input
        type="checkbox"
        :checked="done"
        :aria-label="`${line.document.title} : fait`"
        @change="$emit('toggle')"
      />
    </label>
    <button type="button" class="open" @click="$emit('open')">
      <span class="document-title"
        ><span class="number">{{ line.number }}</span> {{ line.document.title
        }}<template v-if="line.decisive"
          >{{ '\u00A0' }}<span class="star" aria-hidden="true">★</span
          ><span class="sr-only">décisif</span></template
        ></span
      >
      <span class="note">{{ note }}</span>
    </button>
  </li>
</template>

<style scoped>
.document {
  display: flex;
  border-top: 1px solid var(--color-border);
  border-left: 4px solid var(--group-colour);
}

.tick {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3rem;
  cursor: pointer;
}

.tick input {
  width: 1.3rem;
  height: 1.3rem;
  margin: 0;
  accent-color: var(--color-green);
}

.open {
  flex: 1;
  min-width: 0;
  min-height: 3.25rem;
  padding: 0.5rem 0.75rem 0.5rem 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.open:hover .document-title {
  color: var(--color-accent);
}

.document-title,
.note {
  display: block;
}

.number {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.star {
  color: var(--color-yellow);
}

.note {
  color: var(--color-muted);
  font-size: 0.87rem;
}

.document.done .document-title {
  color: var(--color-muted);
  text-decoration: line-through;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
