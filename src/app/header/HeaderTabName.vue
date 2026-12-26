<script setup lang="ts">
/**
 * The name of the current tab in the header: ~/Cours, ~/Parcours, ~/Métiers or
 * ~/Indus (« ~/Tous les cours »… when there is room). The names are laid one
 * on the other, only the current one visible, so the name always takes the
 * room of the longest one: changing tab never moves the rest of the header.
 * On a smartphone the name takes the room left on the first line, and its
 * font gets smaller rather than pushing the header onto one more line. When
 * even the smallest words would run over the name of the site, the tab goes by
 * its initial: ~/C:, ~/P:, ~/M: or ~/I:.
 * « Réviser » and « S'entraîner » go by their own name. It is laid out only on
 * its page, so that it never makes the names of the tabs smaller elsewhere.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { HOME_TABS } from '../home/homeTabs.ts'
import {
  TAB_NAME_MIN_SCALE,
  fittedFontSize,
  tabInitial,
  tabNameForm,
  type TabNameForm,
  type TabNameRoom,
} from './domain/tabNameFit.ts'
import { headerNameOfRoute, type HeaderName } from './headerName.ts'

const route = useRoute()
const current = computed(() =>
  headerNameOfRoute(typeof route.name === 'string' ? route.name : undefined),
)
const laidOut = computed<readonly HeaderName[]>(() =>
  HOME_TABS.some((tab) => tab.route === current.value.route)
    ? HOME_TABS
    : [...HOME_TABS, current.value],
)

const names = useTemplateRef<HTMLElement>('names')

const form = ref<TabNameForm>('words')

/** Lays the names out in a form, at the normal size, and measures the room they have. */
function measure(box: HTMLElement, link: HTMLElement, tried: TabNameForm): TabNameRoom {
  box.classList.toggle('initials', tried === 'initial')
  box.style.fontSize = ''
  const baseSize = Number.parseFloat(getComputedStyle(box).fontSize)
  return {
    baseSize,
    minSize: baseSize * TAB_NAME_MIN_SCALE,
    currentSize: baseSize,
    available: link.getBoundingClientRect().width,
    natural: box.getBoundingClientRect().width,
  }
}

function fit() {
  const box = names.value
  const link = box?.parentElement
  if (!box || !link) return
  let room = measure(box, link, 'words')
  form.value = tabNameForm(room)
  if (form.value === 'initial') room = measure(box, link, 'initial')
  const size = fittedFontSize(room)
  if (size < room.baseSize) box.style.fontSize = `${size}px`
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
  <RouterLink
    :to="current.route"
    class="home-link"
    :aria-label="form === 'initial' ? current.label : undefined"
    ><span ref="names" class="tab-names"
      ><span
        v-for="tab in laidOut"
        :key="tab.route"
        class="tab-name"
        :class="{ current: tab.route === current.route }"
        ><span class="prompt" aria-hidden="true">~/</span
        ><span class="words-long">{{ tab.longLabel }}</span
        ><span class="words-short">{{ tab.label }}</span
        ><span class="words-initial">{{ tabInitial(tab.label) }}</span></span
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

/* The names in the same cell: the cell is as wide as the longest. */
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

.words-short,
.words-initial {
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

/* No room left for the words, even small: ~/C:, ~/P:, ~/M: or ~/I:. */
.initials .words-long,
.initials .words-short {
  display: none;
}

.initials .words-initial {
  display: inline;
}
</style>
