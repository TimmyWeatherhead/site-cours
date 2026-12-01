<script setup lang="ts">
/**
 * Theme and text size controls (V06), remembered in the browser: a light
 * switch for the theme (its knob slides from the sun to the moon), and an
 * « Aa » button that opens the three text sizes.
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import {
  applyDisplayPreferences,
  readDisplayPreferences,
  saveDisplayPreferences,
  type DisplayPreferences,
  type TextSize,
} from './displayPreferences.ts'

const SIZE_NAMES: Readonly<Record<TextSize, string>> = {
  small: 'Petite',
  normal: 'Normale',
  large: 'Grande',
}
const SIZES = Object.keys(SIZE_NAMES) as TextSize[]

const preferences = ref<DisplayPreferences>(readDisplayPreferences(localStorage))

watch(
  preferences,
  (current) => {
    applyDisplayPreferences(document.documentElement, current)
    saveDisplayPreferences(localStorage, current)
  },
  { immediate: true },
)

const light = computed(() => preferences.value.theme === 'light')

function toggleTheme() {
  preferences.value = { ...preferences.value, theme: light.value ? 'dark' : 'light' }
}

const menuOpen = ref(false)
const sizeButton = useTemplateRef<HTMLButtonElement>('size-button')
const sizeMenu = useTemplateRef<HTMLElement>('size-menu')

function setTextSize(textSize: TextSize) {
  preferences.value = { ...preferences.value, textSize }
}

/** A mouse click on a size closes the menu; the arrow keys only change the size. */
function chooseWithPointer(event: MouseEvent) {
  if (event.detail > 0) menuOpen.value = false
}

function closeMenu() {
  menuOpen.value = false
  sizeButton.value?.focus()
}

function closeOnOutsidePointer(event: Event) {
  const target = event.target as Node | null
  if (!menuOpen.value || target === null) return
  if (sizeMenu.value?.contains(target) || sizeButton.value?.contains(target)) return
  menuOpen.value = false
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsidePointer))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOnOutsidePointer))
</script>

<template>
  <div class="display-settings">
    <button
      type="button"
      role="switch"
      data-setting="theme"
      class="theme-switch"
      aria-label="Thème clair"
      :aria-checked="light"
      :title="light ? 'Passer au thème sombre' : 'Passer au thème clair'"
      @click="toggleTheme"
    >
      <span class="knob">
        <svg v-if="light" aria-hidden="true" viewBox="0 0 24 24" class="icon">
          <path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7Z" />
        </svg>
        <svg v-else aria-hidden="true" viewBox="0 0 24 24" class="icon">
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"
          />
        </svg>
      </span>
    </button>

    <div class="text-size">
      <button
        ref="size-button"
        type="button"
        data-setting="text-size"
        class="size-button"
        :aria-label="`Taille du texte : ${SIZE_NAMES[preferences.textSize]}`"
        title="Taille du texte"
        aria-controls="text-size-menu"
        :aria-expanded="menuOpen"
        @click="menuOpen = !menuOpen"
      >
        Aa
      </button>
      <div
        v-show="menuOpen"
        id="text-size-menu"
        ref="size-menu"
        role="radiogroup"
        aria-label="Taille du texte"
        class="size-menu"
        @keydown.escape="closeMenu"
      >
        <label v-for="size in SIZES" :key="size" :class="`size-${size}`">
          <input
            type="radio"
            name="text-size"
            :value="size"
            :checked="preferences.textSize === size"
            @change="setTextSize(size)"
            @click="chooseWithPointer"
          />
          {{ SIZE_NAMES[size] }}
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.display-settings {
  display: flex;
  gap: 0.6rem;
  align-items: center;
}

.icon {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Light switch: the knob slides from the sun (dark theme) to the moon (light theme). */
.theme-switch {
  position: relative;
  width: 3.5rem;
  height: 1.875rem;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--color-accent) 50%, transparent);
  border-radius: 999px;
  background: var(--color-surface);
  box-shadow:
    inset 0 0 0.6rem color-mix(in srgb, var(--color-accent) 15%, transparent),
    0 0 0.8rem color-mix(in srgb, var(--color-accent) 25%, transparent);
  cursor: pointer;
}

.knob {
  position: absolute;
  top: 0.1875rem;
  left: 0.1875rem;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: 1.375rem;
  height: 1.375rem;
  border: 1px solid var(--color-accent);
  border-radius: 50%;
  background: var(--color-background);
  color: var(--color-accent);
  box-shadow: 0 0 0.6rem color-mix(in srgb, var(--color-accent) 60%, transparent);
  transition: left 0.25s ease;
}

.theme-switch[aria-checked='true'] {
  border-color: color-mix(in srgb, var(--color-violet) 50%, transparent);
  box-shadow: inset 0 0 0.5rem color-mix(in srgb, var(--color-violet) 12%, transparent);
}

.theme-switch[aria-checked='true'] .knob {
  left: calc(100% - 1.5625rem);
  border-color: var(--color-violet);
  color: var(--color-violet);
  box-shadow: 0 0 0.5rem color-mix(in srgb, var(--color-violet) 35%, transparent);
}

.text-size {
  position: relative;
}

.size-button {
  min-width: 2.25rem;
  height: 1.875rem;
  padding: 0 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
  color: var(--color-text);
  font: 600 0.9rem var(--font-text);
  cursor: pointer;
}

.size-button[aria-expanded='true'],
.size-button:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.size-menu {
  position: absolute;
  top: calc(100% + 0.4rem);
  right: 0;
  z-index: 20;
  display: grid;
  gap: 0.125rem;
  min-width: 9rem;
  padding: 0.375rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  box-shadow: 0 0.75rem 1.5rem -0.75rem color-mix(in srgb, var(--color-accent) 35%, transparent);
}

.size-menu label {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.3rem 0.5rem;
  border-radius: 0.4rem;
  cursor: pointer;
}

.size-menu label:hover,
.size-menu label:has(:checked) {
  background: color-mix(in srgb, var(--color-accent) 14%, transparent);
}

.size-menu input {
  accent-color: var(--color-accent);
  margin: 0;
}

.size-small {
  font-size: 0.875rem;
}

.size-large {
  font-size: 1.125rem;
}

@media (prefers-reduced-motion: reduce) {
  .knob {
    transition: none;
  }
}
</style>
