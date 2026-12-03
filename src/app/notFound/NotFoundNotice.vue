<script setup lang="ts">
/**
 * What a visitor sees where nothing is found (an unknown address, a course
 * not published): a golden spiral draws itself
 * square by square, copies of it bloom around its eye and the rosette turns;
 * while it fades away, still turning, the next rosette already draws itself
 * (a second layer, 14 s behind). Drawn at once and still when the visitor
 * asked for less motion.
 */
import { RouterLink } from 'vue-router'
import { goldenSpiral } from './goldenSpiral.ts'

defineProps<{
  /** The address asked for. */
  path: string
  title: string
  message: string
}>()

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
  <div class="not-found">
    <svg class="golden-spiral" aria-hidden="true" :viewBox="viewBox" width="320" height="320">
      <defs>
        <linearGradient
          id="golden-spiral-gradient"
          gradientUnits="userSpaceOnUse"
          :x1="spiral.box.x"
          :y1="spiral.box.y"
          :x2="spiral.box.x + spiral.box.width"
          :y2="spiral.box.y + spiral.box.height"
        >
          <stop offset="0" class="from" />
          <stop offset="1" class="to" />
        </linearGradient>
        <radialGradient id="golden-spiral-halo">
          <stop offset="0" class="halo-in" />
          <stop offset="1" class="halo-out" />
        </radialGradient>
      </defs>
      <circle class="halo" :cx="eye.x" :cy="eye.y" :r="radius * 0.7" />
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
            :href="`#golden-spiral-figure-${layer}`"
            :transform="`rotate(${turn} ${eye.x} ${eye.y})`"
          />
        </g>
        <g :id="`golden-spiral-figure-${layer}`">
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
          <path class="spiral" :d="spiral.path" pathLength="1" />
        </g>
      </g>
    </svg>

    <p class="command"><span class="prompt">$ cd</span> {{ path }}</p>
    <h1 class="aurora-title">{{ title }}</h1>
    <p>{{ message }}</p>
    <p class="ways">
      <RouterLink :to="{ name: 'home' }" class="way"
        ><span class="prompt">~/</span>Tous les cours</RouterLink
      >
      <RouterLink :to="{ name: 'search' }" class="way">Rechercher un cours</RouterLink>
    </p>
  </div>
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

.from {
  stop-color: var(--color-accent);
}

.to {
  stop-color: var(--color-violet);
}

.halo-in {
  stop-color: var(--color-glow-accent);
}

.halo-out {
  stop-color: var(--color-background);
  stop-opacity: 0;
}

.halo {
  fill: url(#golden-spiral-halo);
}

/* Widths in units of the figure, about 1 and 2 pixels at full size. */
.square,
.spiral {
  fill: none;
  /* Round caps would leave a dot where a stroke is not drawn yet. */
  stroke-linecap: butt;
}

.square {
  stroke: var(--color-cyan);
  stroke-opacity: 0.6;
  stroke-width: 0.18;
}

.spiral {
  stroke: url(#golden-spiral-gradient);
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

.command {
  margin: 1.5rem 0 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  overflow-wrap: anywhere;
}

.prompt {
  color: var(--color-green);
}

h1 {
  margin: 0.5rem 0;
}

.ways {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.way {
  padding: 0.5rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  text-decoration: none;
}

.way:hover {
  border-color: var(--color-accent);
}
</style>
