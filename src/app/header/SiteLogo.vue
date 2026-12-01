<script lang="ts">
/** Each shape stays 45 seconds, then the change takes 0.6 seconds. */
export const LOGO_HOLD_MS = 45_000
export const LOGO_CHANGE_MS = 600
</script>

<script setup lang="ts">
/**
 * Logo of the header: the cube of the tab icon, which turns into a sphere
 * every 45 seconds, then back. It is drawn in the colours of the theme, and
 * stays a still cube for a visitor who asked for less motion. Decoration only.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { faviconShapes, morphProgressWith } from '../favicon/faviconMorph.ts'

/** Pictures per second while the shape changes. */
const FRAMES_PER_SECOND = 30
const TICK_MS = 1000 / FRAMES_PER_SECOND

const progress = ref(0)
const shapes = computed(() => faviconShapes(progress.value))

let elapsed = 0
let timer: number | undefined
onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  timer = window.setInterval(() => {
    if (document.hidden) return
    elapsed += TICK_MS
    const next = morphProgressWith(elapsed, LOGO_HOLD_MS, LOGO_CHANGE_MS)
    if (next !== progress.value) progress.value = next
  }, TICK_MS)
})
onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <span class="site-logo">
    <svg aria-hidden="true" viewBox="0 0 64 64" width="26" height="26">
      <defs>
        <linearGradient
          id="site-logo-gradient"
          gradientUnits="userSpaceOnUse"
          x1="10"
          y1="10"
          x2="54"
          y2="54"
        >
          <stop offset="0" class="from" />
          <stop offset="1" class="to" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke="url(#site-logo-gradient)"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path class="outline" :d="shapes.outline" stroke-width="5" />
        <path class="equator" :d="shapes.equator" stroke-width="4" />
        <path class="meridian-low" :d="shapes.meridianLow" stroke-width="4" />
        <path
          class="meridian-high"
          :d="shapes.meridianHigh"
          stroke-width="4"
          :opacity="shapes.fade"
        />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.site-logo {
  display: inline-flex;
  filter: drop-shadow(0 0 0.35rem color-mix(in srgb, var(--color-accent) 45%, transparent));
}

.from {
  stop-color: var(--color-accent);
}

.to {
  stop-color: var(--color-violet);
}
</style>
