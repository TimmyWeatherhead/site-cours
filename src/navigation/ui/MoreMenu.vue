<script setup lang="ts">
/**
 * « Plus », the last entry of the menu: the subjects and the pages that are
 * not one of the four entries, so that the menu leads to the whole site. The
 * list opens under the header of a computer, above the bar of a phone. It
 * closes when a page is chosen, on a press elsewhere and with Escape.
 */
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { browseCatalog } from '../../catalog/application/browseCatalog.ts'
import { SUBJECT_ROUTE } from '../../catalog/application/contentPaths.ts'
import { useContentRepository } from '../../catalog/ui/contentRepository.ts'
import { PAGES_UNDER_MORE } from '../domain/menuSections.ts'
import { TIMMY_HOME } from '../domain/timmyHome.ts'

const props = defineProps<{ bar?: boolean; tucked?: boolean }>()

const route = useRoute()
const open = ref(false)
const menu = useTemplateRef<HTMLElement>('menu')
const button = useTemplateRef<HTMLButtonElement>('button')
const subjects = shallowRef<readonly { readonly id: string; readonly name: string }[]>([])

/** Without the catalog, the pages still show. */
browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status === 'found') subjects.value = result.catalog.subjects
  },
  () => {},
)

function closeOnPressElsewhere(event: Event) {
  if (!menu.value?.contains(event.target as Node)) open.value = false
}
function closeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !open.value) return
  open.value = false
  button.value?.focus()
}
function closeWhenFocusLeaves(event: FocusEvent) {
  if (event.relatedTarget && !menu.value?.contains(event.relatedTarget as Node)) open.value = false
}
onMounted(() => {
  document.addEventListener('pointerdown', closeOnPressElsewhere)
  document.addEventListener('keydown', closeOnEscape)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOnPressElsewhere)
  document.removeEventListener('keydown', closeOnEscape)
})
watch([() => route.fullPath, () => props.tucked], () => (open.value = false))
</script>

<template>
  <div ref="menu" class="more" :class="{ 'in-bar': bar }" @focusout="closeWhenFocusLeaves">
    <button
      ref="button"
      type="button"
      class="more-button"
      aria-controls="plus-de-pages"
      :aria-expanded="open"
      @click="open = !open"
    >
      <svg v-if="bar" aria-hidden="true" viewBox="0 0 24 24" class="more-icon">
        <path d="M5 12h.01M12 12h.01M19 12h.01" />
      </svg>
      Plus
    </button>
    <div v-show="open" id="plus-de-pages" class="panel">
      <div v-if="subjects.length > 0">
        <p id="plus-matieres" class="panel-title">Matières</p>
        <ul aria-labelledby="plus-matieres">
          <li v-for="subject in subjects" :key="subject.id">
            <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`" @click="open = false">{{
              subject.name
            }}</RouterLink>
          </li>
        </ul>
      </div>
      <div>
        <p id="plus-pages" class="panel-title">Autres pages</p>
        <ul aria-labelledby="plus-pages">
          <li v-for="page in PAGES_UNDER_MORE" :key="page.route">
            <!-- A part of a page is not the open page. -->
            <RouterLink
              :to="page.route"
              :aria-current-value="page.route.includes('#') ? 'false' : 'page'"
              @click="open = false"
              >{{ page.label }}</RouterLink
            >
          </li>
          <li><a :href="TIMMY_HOME">Accueil de Timmy</a></li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.more {
  position: relative;
}

.more-button {
  box-sizing: content-box;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  border-block: 3px solid transparent;
  background: none;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.more:not(.in-bar) .more-button {
  border-top: 0;
}

.more-button:hover {
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

.more-button[aria-expanded='true'] {
  color: var(--color-text);
  font-weight: 650;
}

.panel {
  position: absolute;
  top: calc(100% + 0.375rem);
  right: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 1.5rem;
  box-sizing: border-box;
  width: 30rem;
  max-height: calc(100vh - 5rem);
  padding: 1rem 1.25rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 1rem;
  text-align: start;
}

.panel-title {
  margin: 0 0 0.25rem;
  color: var(--color-muted);
  font-size: 0.9375rem;
}

.panel ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.panel a {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text);
  line-height: 1.25;
  text-decoration: none;
}

.panel a:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.panel a[aria-current='page'] {
  font-weight: 650;
}

/* At the bottom of a phone: the list covers its width, above the bar. */
.in-bar {
  position: static;
  display: grid;
}

.in-bar .more-button {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  align-items: center;
  justify-content: center;
  margin-top: -1px;
  border-bottom: 0;
  color: var(--color-muted);
  line-height: 1.2;
}

.in-bar .more-button[aria-expanded='true'] {
  border-color: var(--color-text);
  color: var(--color-text);
}

.in-bar .more-button:focus-visible {
  outline-offset: -4px;
}

.more-icon {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.5;
  stroke-linecap: round;
}

.in-bar .panel {
  top: auto;
  right: 0;
  bottom: 100%;
  left: 0;
  gap: 0 1rem;
  width: auto;
  max-height: calc(100vh - var(--bottom-bar) - var(--header-height, 0px));
  max-height: calc(100dvh - var(--bottom-bar) - var(--header-height, 0px));
  padding: 1rem max(1rem, 2.4vw);
  border-width: 1px 0;
}
</style>
