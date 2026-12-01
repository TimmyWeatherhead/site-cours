<script lang="ts">
/** Each change of shape takes 0.6 seconds. */
export const LOGO_CHANGE_MS = 600
</script>

<script setup lang="ts">
/**
 * Logo of the header: the cube of the tab icon, which turns into a sphere and
 * back, holding each shape as long as the Fibonacci sequence says. Hovered,
 * it shows the other shape until the pointer leaves, then its cycle goes on
 * where it stopped. Still when the visitor asked for less motion.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { faviconShapes } from '../favicon/faviconMorph.ts'
import { approach, LOGO_HOLDS_MS, logoProgressAt } from './logoRhythm.ts'

const FRAMES_PER_SECOND = 30
const TICK_MS = 1000 / FRAMES_PER_SECOND
const STEP = TICK_MS / LOGO_CHANGE_MS

const shown = ref(0)
const shapes = computed(() => faviconShapes(shown.value))
const hovered = ref(false)
/** Shape the hover shows: the other one than before the hover. */
let hoverTarget = 1
let elapsed = 0
let still = true
let returning = false
let timer: number | undefined

const cycle = () => logoProgressAt(elapsed, LOGO_HOLDS_MS, LOGO_CHANGE_MS)

function enter() {
  hovered.value = true
  hoverTarget = 1 - Math.round(cycle())
  if (still) shown.value = hoverTarget
}

function leave() {
  hovered.value = false
  if (still) shown.value = cycle()
  else returning = true
}

function tick() {
  if (document.hidden) return
  if (hovered.value) {
    shown.value = approach(shown.value, hoverTarget, STEP)
    return
  }
  if (returning) {
    // After a hover, ease back to the shape of the cycle before going on.
    shown.value = approach(shown.value, cycle(), STEP)
    returning = shown.value !== cycle()
    return
  }
  elapsed += TICK_MS
  shown.value = cycle()
}

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  still = false
  timer = window.setInterval(tick, TICK_MS)
})
onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <span class="site-logo" @mouseenter="enter" @mouseleave="leave">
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
