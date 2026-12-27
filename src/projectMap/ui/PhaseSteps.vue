<script setup lang="ts">
/**
 * The phases of the project as chevrons that follow one another: from left to
 * right on a computer, wider where more documents are written; from top to
 * bottom on a smaller screen. Each one opens its documents.
 */
import type { PhaseView } from '../application/projectView.ts'

const props = defineProps<{
  phases: readonly PhaseView[]
  /** The phase whose documents are shown; none when the filters show them all. */
  current?: string
}>()
defineEmits<{ choose: [id: string] }>()

/** Under this number of documents, a chevron keeps the width its name needs. */
const NARROWEST = 8
const VIOLET_AT_THE_END = 100
/** From the blue of the start to the violet of the end, as the band of the page. */
const colourOf = (index: number) =>
  `color-mix(in srgb, var(--color-violet) ${Math.round((index / Math.max(1, props.phases.length - 1)) * VIOLET_AT_THE_END)}%, var(--color-accent))`
</script>

<template>
  <ol class="steps" aria-label="Étapes du projet">
    <li
      v-for="(phase, index) in phases"
      :key="phase.id"
      class="step"
      :style="{
        '--step-colour': colourOf(index),
        '--step-weight': Math.max(phase.shown.length, NARROWEST),
      }"
    >
      <button
        type="button"
        :aria-pressed="phase.id === current"
        :disabled="phase.shown.length === 0"
        @click="$emit('choose', phase.id)"
      >
        <span class="step-name">{{ phase.name }}</span>
        <span class="step-count"
          >{{ phase.shown.length
          }}<span class="visually-hidden">
            document{{ phase.shown.length > 1 ? 's' : '' }}</span
          ></span
        >
      </button>
    </li>
  </ol>
</template>

<style scoped>
/* Phones and tablets: each chevron points down to the next one. */
.steps {
  --point: 13px;

  margin: 0;
  padding: 0;
  list-style: none;
}

.step + .step {
  margin-top: calc(4px - var(--point));
}

.step button {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  width: 100%;
  min-height: 3.875rem;
  padding: calc(var(--point) + 0.25rem) 0.875rem var(--point);
  border: 0;
  background: var(--step-colour);
  color: var(--color-background);
  font: inherit;
  text-align: start;
  cursor: pointer;
  clip-path: polygon(
    0 0,
    50% var(--point),
    100% 0,
    100% calc(100% - var(--point)),
    50% 100%,
    0 calc(100% - var(--point))
  );
}

.step:first-child button {
  min-height: 3.375rem;
  padding-top: 0.375rem;
  clip-path: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--point)),
    50% 100%,
    0 calc(100% - var(--point))
  );
}

.step button[aria-pressed='true'] {
  background: var(--color-text);
}

.step button:disabled {
  opacity: 0.4;
  cursor: default;
}

.step button:not(:disabled):hover .step-name {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.step button:focus-visible {
  outline: none;
}

.step button:focus-visible .step-name {
  outline: 3px solid var(--color-background);
  outline-offset: 3px;
}

.step-name {
  font-weight: 650;
  line-height: 1.2;
}

.step-count {
  position: relative;
  font-size: 1.5rem;
  font-weight: 300;
  line-height: 1;
}

@media (min-width: 64rem) {
  .steps {
    --point: 18px;

    display: flex;
    height: 9.375rem;
  }

  .step {
    flex: var(--step-weight) 1 0;
    min-width: 130px;
  }

  .step + .step {
    margin-top: 0;
    margin-left: calc(5px - var(--point));
  }

  .step button,
  .step:first-child button {
    flex-direction: column;
    align-items: flex-start;
    height: 100%;
    padding: 0.75rem calc(var(--point) - 0.25rem) 0.75rem calc(var(--point) + 0.25rem);
    font-size: 0.9375rem;
    clip-path: polygon(
      0 0,
      calc(100% - var(--point)) 0,
      100% 50%,
      calc(100% - var(--point)) 100%,
      0 100%,
      var(--point) 50%
    );
  }

  .step:first-child button {
    padding-left: 0.875rem;
    clip-path: polygon(
      0 0,
      calc(100% - var(--point)) 0,
      100% 50%,
      calc(100% - var(--point)) 100%,
      0 100%
    );
  }

  .step-name {
    max-width: 100%;
    hyphens: auto;
  }

  .step-count {
    font-size: 2.375rem;
  }
}
</style>
