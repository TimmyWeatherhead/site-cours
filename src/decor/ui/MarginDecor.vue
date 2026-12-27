<script setup lang="ts">
/**
 * Decoration of the free margins on wide screens, behind the page: the name
 * of the maker sprayed vertically on the left, two Fibonacci gears on the
 * right that turn with the vertical scroll. A margin too narrow, or taken by
 * the side bar, stays empty; on a smartphone nothing shows. Screen readers
 * skip it, printing drops it, and with reduced motion the gears stay still.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { SITE_MAKER } from '../../app/maker/siteMaker.ts'
import { DECOR_SETTINGS } from '../application/decorSettings.ts'
import { createGearPair, gearOutline, meshAt } from '../domain/fibonacciGears.ts'
import {
  contactProgress,
  freeMargins,
  type FreeMargins,
  type Margin,
} from '../domain/marginDecor.ts'
import { CONTENT_SELECTOR, readPageLayout, remInPixels } from './pageLayout.ts'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const DEGREES_PER_RADIAN = 180 / Math.PI
const HALF_TURN_DEGREES = 180
const QUARTER_TURN_DEGREES = 90
/** Room left around the gears in the drawing, as a share of a tooth. */
const DRAWING_PADDING_TEETH = 2

const pair = createGearPair(DECOR_SETTINGS.gears)
const drivingOutline = gearOutline(pair, 'driving')
const drivenOutline = gearOutline(pair, 'driven')
const reach = pair.outerRadius + DRAWING_PADDING_TEETH * DECOR_SETTINGS.gears.toothDepth
/** Axles one above the other: the drawing is turned a quarter turn. */
const viewBox = `${-reach} ${-reach} ${2 * reach} ${pair.axleDistance + 2 * reach}`

const margins = ref<FreeMargins>({ left: undefined, right: undefined })
const turnsDone = ref<number>(DECOR_SETTINGS.travel.start)

const mesh = computed(() => meshAt(pair, turnsDone.value))
const drivingTransform = computed(() => `rotate(${mesh.value.drivingTurn * DEGREES_PER_RADIAN})`)
const drivenTransform = computed(
  () =>
    `translate(${pair.axleDistance} 0) rotate(${mesh.value.drivenTurn * DEGREES_PER_RADIAN + HALF_TURN_DEGREES})`,
)

function place(margin: Margin) {
  return { left: `${margin.start}px`, width: `${margin.width}px` }
}

function measure() {
  const layout = readPageLayout()
  margins.value = layout
    ? freeMargins(layout, DECOR_SETTINGS.minimumMarginRem * remInPixels())
    : { left: undefined, right: undefined }
}

let frame = 0
function followScroll() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    turnsDone.value = contactProgress(
      {
        scrollTop: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        viewportHeight: window.innerHeight,
      },
      DECOR_SETTINGS.travel,
    )
  })
}

let resizes: ResizeObserver | undefined
let pages: MutationObserver | undefined
const moving = !window.matchMedia?.(REDUCED_MOTION).matches

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  const content = document.querySelector(CONTENT_SELECTOR)
  if (content && typeof ResizeObserver !== 'undefined') {
    resizes = new ResizeObserver(measure)
    resizes.observe(content)
  }
  // A new page brings a new <main>, maybe of another width.
  if (content && typeof MutationObserver !== 'undefined') {
    pages = new MutationObserver(measure)
    pages.observe(content, { childList: true })
  }
  if (moving) {
    window.addEventListener('scroll', followScroll, { passive: true })
    followScroll()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  window.removeEventListener('scroll', followScroll)
  resizes?.disconnect()
  pages?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="margin-decor" aria-hidden="true">
    <div v-if="margins.left" class="margin margin-left" :style="place(margins.left)">
      <span class="author-tag">{{ SITE_MAKER }}</span>
    </div>
    <div v-if="margins.right" class="margin margin-right" :style="place(margins.right)">
      <svg class="gears" :viewBox="viewBox" xmlns="http://www.w3.org/2000/svg">
        <g :transform="`rotate(${QUARTER_TURN_DEGREES})`">
          <g class="gear driving" :transform="drivingTransform">
            <path :d="drivingOutline" />
            <circle class="hub" :r="DECOR_SETTINGS.gears.toothDepth" />
            <circle class="axle" :r="DECOR_SETTINGS.gears.toothDepth / 3" />
          </g>
          <g class="gear driven" :transform="drivenTransform">
            <path :d="drivenOutline" />
            <circle class="hub" :r="DECOR_SETTINGS.gears.toothDepth" />
            <circle class="axle" :r="DECOR_SETTINGS.gears.toothDepth / 3" />
          </g>
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.margin {
  position: fixed;
  top: var(--header-height, 4.5rem);
  bottom: 0;
  z-index: -1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
}

/*
 * The name of the maker, thrown up quickly in the urban style, in the gradient
 * of the author name, faded into the background of the screen.
 */
.author-tag {
  font-family: 'Rock Salt', var(--font-code);
  font-size: min(5rem, calc((100vh - var(--header-height, 4.5rem)) / 8));
  line-height: 1;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet), var(--color-pink));
  background-clip: text;
  -webkit-background-clip: text;
  opacity: 0.06;
  filter: blur(1.5px);
  transform: rotate(-90deg) skewX(-8deg);
}

.gears {
  width: auto;
  max-width: 72%;
  height: 86%;
  /* As faded as the name: part of the background of the screen. */
  opacity: 0.22;
}

.gear path {
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.driving path,
.driving .hub {
  fill: color-mix(in srgb, var(--color-accent) 12%, transparent);
  stroke: var(--color-accent);
}

.driven path,
.driven .hub {
  fill: color-mix(in srgb, var(--color-violet) 12%, transparent);
  stroke: var(--color-violet);
}

.hub {
  stroke-width: 1.5;
}

.driving .axle {
  fill: var(--color-accent);
}

.driven .axle {
  fill: var(--color-violet);
}

@media print {
  .margin-decor {
    display: none;
  }
}
</style>
