<script setup lang="ts">
/**
 * The progress bar of the reading (asked by Timmy on 6 December 2026): shown
 * only while a course is read, it can be dragged to any piece of the course;
 * while it moves, it names the part reached. Arrow keys move it one piece.
 */
import { computed, ref } from 'vue'
import { useReadAloud } from './useReadAloud.ts'

const reading = useReadAloud()
const { state } = reading
/** Piece shown while the bar is dragged, before it is let go. */
const dragged = ref<number | undefined>(undefined)

const index = computed(() => (state.value.status === 'idle' ? 0 : state.value.index))
const total = computed(() => (state.value.status === 'idle' ? 0 : state.value.total))
const shown = computed(() => dragged.value ?? index.value)
const share = computed(() => (total.value > 1 ? shown.value / (total.value - 1) : 0))
const section = computed(() => reading.sectionAt(shown.value))

function drag(event: Event) {
  dragged.value = Number((event.target as HTMLInputElement).value) - 1
}

function letGo(event: Event) {
  const target = Number((event.target as HTMLInputElement).value) - 1
  dragged.value = undefined
  if (target !== index.value) reading.seek(target)
}
</script>

<template>
  <div v-if="state.status !== 'idle'" class="seek-bar">
    <input
      type="range"
      min="1"
      :max="total"
      step="1"
      :value="shown + 1"
      :style="{ '--share': share }"
      aria-label="Position de la lecture dans le cours"
      :aria-valuetext="`Passage ${shown + 1} sur ${total}${section ? `, ${section}` : ''}`"
      @input="drag"
      @change="letGo"
    />
    <span class="seek-text">
      <span class="seek-position">{{ shown + 1 }} / {{ total }}</span>
      <span v-if="section" class="seek-section">{{ section }}</span>
    </span>
  </div>
</template>

<style scoped>
.seek-bar {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
  animation: unfold 0.25s ease-out;
}

@keyframes unfold {
  from {
    opacity: 0;
    transform: scaleY(0.4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .seek-bar {
    animation: none;
  }
}

input {
  width: 100%;
  height: 1.1rem;
  margin: 0;
  background: transparent;
  cursor: pointer;
  appearance: none;
}

input::-webkit-slider-runnable-track {
  height: 0.3rem;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    var(--color-accent),
    var(--color-violet) calc(var(--share) * 100%),
    var(--color-border) calc(var(--share) * 100%)
  );
}

input::-moz-range-track {
  height: 0.3rem;
  border-radius: 999px;
  background: var(--color-border);
}

input::-moz-range-progress {
  height: 0.3rem;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
}

input::-webkit-slider-thumb {
  width: 0.95rem;
  height: 0.95rem;
  margin-top: -0.33rem;
  border: 2px solid var(--color-background);
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 1px var(--color-accent);
  appearance: none;
}

input::-moz-range-thumb {
  width: 0.8rem;
  height: 0.8rem;
  border: 2px solid var(--color-background);
  border-radius: 50%;
  background: var(--color-accent);
}

input:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.seek-text {
  display: flex;
  gap: 0.6rem;
  min-width: 0;
  color: var(--color-muted);
  font: 0.72rem var(--font-code);
}

.seek-position {
  flex: none;
}

.seek-section {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
