<script setup lang="ts">
/** Theme and text size controls (V06), remembered in the browser. */
import { ref, watch } from 'vue'
import {
  applyDisplayPreferences,
  readDisplayPreferences,
  saveDisplayPreferences,
  type DisplayPreferences,
  type TextSize,
} from './displayPreferences.ts'

const SIZE_LABELS: Readonly<Record<TextSize, { text: string; label: string }>> = {
  small: { text: 'A−', label: 'Texte petit' },
  normal: { text: 'A', label: 'Texte normal' },
  large: { text: 'A+', label: 'Texte grand' },
}

const preferences = ref<DisplayPreferences>(readDisplayPreferences(localStorage))

watch(
  preferences,
  (current) => {
    applyDisplayPreferences(document.documentElement, current)
    saveDisplayPreferences(localStorage, current)
  },
  { immediate: true },
)

function toggleTheme() {
  const theme = preferences.value.theme === 'dark' ? 'light' : 'dark'
  preferences.value = { ...preferences.value, theme }
}

function setTextSize(textSize: TextSize) {
  preferences.value = { ...preferences.value, textSize }
}
</script>

<template>
  <div class="display-settings">
    <button type="button" data-setting="theme" @click="toggleTheme">
      {{ preferences.theme === 'dark' ? 'Thème clair' : 'Thème sombre' }}
    </button>
    <div role="group" aria-label="Taille du texte" class="text-sizes">
      <button
        v-for="(size, name) in SIZE_LABELS"
        :key="name"
        type="button"
        :aria-label="size.label"
        :aria-pressed="preferences.textSize === name"
        @click="setTextSize(name)"
      >
        {{ size.text }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.display-settings {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.text-sizes {
  display: flex;
  gap: 0.25rem;
}

button {
  font: inherit;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  padding: 0.25rem 0.6rem;
  cursor: pointer;
}

button[aria-pressed='true'] {
  border-color: var(--color-accent);
  color: var(--color-accent);
  font-weight: bold;
}
</style>
