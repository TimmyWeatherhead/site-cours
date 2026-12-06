<script setup lang="ts">
/**
 * The name of the home tab in the header: ~/Cours, ~/Parcours or ~/Métiers
 * (« ~/Tous les cours »… when there is room). The three names are laid one
 * on the other, only the current one visible, so the name always takes the
 * room of the longest one: changing tab never moves the rest of the header.
 * On a smartphone the name takes the room left on the first line, and its
 * font gets smaller rather than pushing the header onto one more line.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { HOME_TABS, tabOfRoute } from '../home/homeTabs.ts'
import { TAB_NAME_MIN_SCALE, fittedFontSize } from './tabNameFit.ts'

const route = useRoute()
const current = computed(() => tabOfRoute(typeof route.name === 'string' ? route.name : undefined))

const names = useTemplateRef<HTMLElement>('names')

function fit() {
  const box = names.value
  const link = box?.parentElement
  if (!box || !link) return
  box.style.fontSize = ''
  const baseSize = Number.parseFloat(getComputedStyle(box).fontSize)
  const size = fittedFontSize({
    baseSize,
    minSize: baseSize * TAB_NAME_MIN_SCALE,
    currentSize: baseSize,
    available: link.getBoundingClientRect().width,
    natural: box.getBoundingClientRect().width,
  })
  if (size < baseSize) box.style.fontSize = `${size}px`
}

let observer: ResizeObserver | undefined
onMounted(() => {
  fit()
  const header = names.value?.closest('header')
  if (typeof ResizeObserver !== 'undefined' && header) {
    observer = new ResizeObserver(fit)
    observer.observe(header)
  }
  void document.fonts?.ready.then(fit)
})
onBeforeUnmount(() => observer?.disconnect())
watch(current, () => void nextTick(fit))
</script>

<template>
  <RouterLink :to="current.route" class="home-link"
    ><span ref="names" class="tab-names"
      ><span
        v-for="tab in HOME_TABS"
        :key="tab.id"
        class="tab-name"
        :class="{ current: tab.id === current.id }"
        ><span class="prompt" aria-hidden="true">~/</span
        ><span class="words-long">{{ tab.longLabel }}</span
        ><span class="words-short">{{ tab.label }}</span></span
      ></span
    ></RouterLink
  >
</template>

<style scoped>
.home-link {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  color: var(--color-text);
  font-weight: 700;
  white-space: nowrap;
  text-decoration: none;
}

.home-link:hover {
  color: var(--color-accent);
}

/* The three names in the same cell: the cell is as wide as the longest. */
.tab-names {
  display: inline-grid;
  justify-items: start;
}

.tab-name {
  grid-area: 1 / 1;
  visibility: hidden;
}

.tab-name.current {
  visibility: visible;
}

.prompt {
  color: var(--color-green);
  font-family: var(--font-code);
  font-weight: 500;
}

.words-short {
  display: none;
}

/* Smartphones: the short name, at the end of the first line, in the room left there. */
@media (max-width: 39.99rem) {
  .home-link {
    flex: 1 1 0;
    justify-content: flex-end;
  }

  .tab-names {
    justify-items: end;
  }

  .words-long {
    display: none;
  }

  .words-short {
    display: inline;
  }
}
</style>
