<script setup lang="ts">
/**
 * Golden rosette of the error pages: a golden spiral draws itself square by
 * square, copies of it bloom around its eye and the rosette turns;
 * while it fades away, still turning, the next rosette already draws itself
 * (a second layer, 14 s behind). Drawn at once and still when the visitor
 * asked for less motion.
 */
import { useId } from 'vue'
import { goldenSpiral } from './goldenSpiral.ts'
import type { ErrorKind } from './errorKind.ts'

defineProps<{
  /** Each kind of error has its colours, all from the site's palette. */
  kind: ErrorKind
  /** Small, for the side bar. */
  small?: boolean
}>()

/** Several rosettes can share a page (side bar and page): ids of their own. */
const id = useId()

const SQUARES = 8
/** Copies of the figure around its eye, as the petals of a flower. */
const PETALS = 5

const spiral = goldenSpiral(SQUARES)
const { eye } = spiral
const radius = Math.max(
  ...[spiral.box.x, spiral.box.x + spiral.box.width].flatMap((x) =>
    [spiral.box.y, spiral.box.y + spiral.box.height].map((y) => Math.hypot(x - eye.x, y - eye.y)),
  ),
)
/** The view box starts at the figure's (0, 0): the rosette turns around the eye. */
const pivot = `${eye.x}px ${eye.y}px`
const viewBox = `${eye.x - radius} ${eye.y - radius} ${2 * radius} ${2 * radius}`
/** Two rosettes take turns, so one draws itself while the other fades. */
const LAYERS = [0, 1]
const petalTurns = Array.from({ length: PETALS - 1 }, (_, index) => ((index + 1) * 360) / PETALS)
</script>

<template>
  <svg
    :class="['golden-spiral', `kind-${kind}`, { small }]"
    aria-hidden="true"
    :viewBox="viewBox"
    width="320"
    height="320"
  >
    <defs>
      <linearGradient
        :id="`${id}-gradient`"
        gradientUnits="userSpaceOnUse"
        :x1="spiral.box.x"
        :y1="spiral.box.y"
        :x2="spiral.box.x + spiral.box.width"
        :y2="spiral.box.y + spiral.box.height"
      >
        <stop offset="0" class="from" />
        <stop offset="1" class="to" />
      </linearGradient>
      <radialGradient :id="`${id}-halo`">
        <stop offset="0" class="halo-in" />
        <stop offset="1" class="halo-out" />
      </radialGradient>
    </defs>
    <circle class="halo" :fill="`url(#${id}-halo)`" :cx="eye.x" :cy="eye.y" :r="radius * 0.7" />
    <g
      v-for="layer in LAYERS"
      :key="layer"
      class="rosette"
      :style="{ '--layer': layer, transformOrigin: pivot }"
    >
      <g class="petals">
        <use
          v-for="turn in petalTurns"
          :key="turn"
          :href="`#${id}-figure-${layer}`"
          :transform="`rotate(${turn} ${eye.x} ${eye.y})`"
        />
      </g>
      <g :id="`${id}-figure-${layer}`">
        <rect
          v-for="(square, index) in spiral.squares"
          :key="index"
          class="square"
          :x="square.x"
          :y="square.y"
          :width="square.size"
          :height="square.size"
          pathLength="1"
          :style="{ '--order': index }"
        />
        <path class="spiral" :d="spiral.path" pathLength="1" :stroke="`url(#${id}-gradient)`" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.golden-spiral {
  width: min(20rem, 80vw);
  height: auto;
  overflow: visible;
}

/*
 * Colours by kind of error (errorKind.ts): not found in blue and violet,
 * network in orange and pink, site updated in green and cyan.
 */
.kind-not-found {
  --rosette-from: var(--color-accent);
  --rosette-to: var(--color-violet);
  --rosette-squares: var(--color-cyan);
  --rosette-halo: var(--color-glow-accent);
}

.kind-network {
  --rosette-from: var(--color-orange);
  --rosette-to: var(--color-pink);
  --rosette-squares: var(--color-yellow);
  --rosette-halo: color-mix(in srgb, var(--color-orange) 18%, var(--color-background));
}

.kind-updated {
  --rosette-from: var(--color-green);
  --rosette-to: var(--color-cyan);
  --rosette-squares: var(--color-green);
  --rosette-halo: color-mix(in srgb, var(--color-green) 18%, var(--color-background));
}

.small {
  width: 4.5rem;
}

.from {
  stop-color: var(--rosette-from);
}

.to {
  stop-color: var(--rosette-to);
}

.halo-in {
  stop-color: var(--rosette-halo);
}

.halo-out {
  stop-color: var(--color-background);
  stop-opacity: 0;
}

/* Widths in units of the figure, about 1 and 2 pixels at full size. */
.square,
.spiral {
  fill: none;
  /* Round caps would leave a dot where a stroke is not drawn yet. */
  stroke-linecap: butt;
}

.square {
  stroke: var(--rosette-squares);
  stroke-opacity: 0.6;
  stroke-width: 0.18;
}

.spiral {
  stroke-width: 0.36;
}

.petals {
  opacity: 0.3;
}

.rosette {
  transform-box: view-box;
}

@media (prefers-reduced-motion: reduce) {
  .rosette + .rosette {
    display: none;
  }
}

/*
 * One rosette lives 28 s: squares then curve drawn (0–5 s), copies bloom
 * (5–8 s), it turns from 5 s at about 7° a second, fades out while turning
 * (14–18 s), then rests unseen. The second one runs 14 s behind, so a new
 * rosette starts drawing as the last one fades: 5 s = 17.86 %, 8 s = 28.57 %,
 * 14 s = 50 %, 18 s = 64.29 %.
 */
@media (prefers-reduced-motion: no-preference) {
  .rosette {
    --cycle: 28s;
    --late: calc(var(--layer) * var(--cycle) / 2);

    animation: rosette var(--cycle) linear var(--late) infinite both;
  }

  .square,
  .spiral {
    /* A gap a bit longer than the stroke: no sliver shows before it is drawn. */
    stroke-dasharray: 1 1.1;
    animation: draw-square var(--cycle) ease-out infinite both;
  }

  /* The squares come one by one, from the smallest, then the curve. */
  .square {
    animation-delay: calc(var(--late) + var(--order) * 0.25s);
  }

  .spiral {
    animation-name: draw-spiral;
    animation-delay: calc(var(--late) + 2s);
  }

  .petals {
    animation: bloom var(--cycle) ease-in-out var(--late) infinite both;
  }
}

/* Drawn in 0.9 s, rubbed out once the rosette is no longer seen. */
@keyframes draw-square {
  0% {
    stroke-dashoffset: 1.05;
  }
  3.21%,
  64.29% {
    stroke-dashoffset: 0;
  }
  64.3%,
  100% {
    stroke-dashoffset: 1.05;
  }
}

/* Drawn in 3 s. */
@keyframes draw-spiral {
  0% {
    stroke-dashoffset: 1.05;
  }
  10.71%,
  64.29% {
    stroke-dashoffset: 0;
  }
  64.3%,
  100% {
    stroke-dashoffset: 1.05;
  }
}

@keyframes bloom {
  0%,
  17.86% {
    opacity: 0;
  }
  28.57%,
  100% {
    opacity: 0.3;
  }
}

@keyframes rosette {
  0%,
  17.86% {
    transform: rotate(0);
    opacity: 1;
  }
  50% {
    transform: rotate(66deg);
    opacity: 1;
  }
  64.29% {
    transform: rotate(94deg);
    opacity: 0;
  }
  64.3%,
  100% {
    transform: rotate(0);
    opacity: 0;
  }
}
</style>
