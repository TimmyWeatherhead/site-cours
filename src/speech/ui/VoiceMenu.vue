<script setup lang="ts">
/**
 * The list of all the voices, grouped as Femme / Homme / Autres voix
 * synthétiques, each with its licence: radio buttons in a panel opened by
 * its button, closed by Échap or a click outside.
 */
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { voicesByGender, type Voice } from '../domain/voice.ts'
import { useReadAloud } from './useReadAloud.ts'
import { GENDER_GROUPS } from './voiceLabels.ts'

const props = defineProps<{ placement: 'below' | 'above' }>()
defineSlots<{ default(): unknown }>()

const reading = useReadAloud()
const open = ref(false)
const root = ref<HTMLElement>()
const panelId = useId()
const groups = computed(() => voicesByGender(reading.catalog.voices))

function pick(voice: Voice) {
  reading.choose(voice, reading.choice.value?.speed ?? 1)
  open.value = false
}

function closeOutside(event: Event) {
  if (open.value && !root.value?.contains(event.target as Node)) open.value = false
}
function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}
document.addEventListener('pointerdown', closeOutside)
document.addEventListener('keydown', closeOnEscape)
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('keydown', closeOnEscape)
})
</script>

<template>
  <span ref="root" class="voice-menu">
    <button
      type="button"
      class="listen-button"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="open = !open"
    >
      <slot />
    </button>
    <div v-if="open" :id="panelId" class="voice-panel" :class="props.placement">
      <fieldset v-for="group in groups" :key="group.gender">
        <legend>{{ GENDER_GROUPS[group.gender] }}</legend>
        <label v-for="voice in group.voices" :key="voice.id">
          <input
            type="radio"
            name="voix"
            :value="voice.id"
            :checked="reading.choice.value?.voice.id === voice.id"
            @change="pick(voice)"
          />
          {{ voice.label }} <small>{{ reading.licence(voice) }}</small>
        </label>
      </fieldset>
    </div>
  </span>
</template>

<style scoped>
.voice-menu {
  position: relative;
  display: inline-flex;
}

.voice-panel {
  position: absolute;
  left: 0;
  z-index: 60;
  min-width: 16rem;
  max-width: calc(100vw - 2rem);
  padding: 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.35);
  font: 500 0.8rem var(--font-code);
}

.voice-panel.below {
  top: calc(100% + 0.4rem);
}

.voice-panel.above {
  bottom: calc(100% + 0.6rem);
}

fieldset {
  margin: 0;
  padding: 0.2rem 0 0.3rem;
  border: 0;
}

legend {
  padding: 0.3rem 0.5rem 0.1rem;
  color: var(--color-muted);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

label {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.3rem 0.5rem;
  border-radius: 0.35rem;
  cursor: pointer;
}

label:has(input:checked) {
  background: color-mix(in srgb, var(--color-accent) 12%, transparent);
  color: var(--color-accent);
}

small {
  margin-left: auto;
  color: var(--color-muted);
}
</style>
