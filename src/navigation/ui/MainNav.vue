<script setup lang="ts">
/**
 * The four entries of the course site (navigation/domain/mainNav.ts), the one
 * of the open page marked, then « Plus », which leads to all the other pages.
 * A computer has room for « Projet industriel » too, the page that professionals
 * come for (asked by Timmy on 2026-12-27); on a phone it is the first of « Plus ». `bar`: fixed at the bottom of a phone or a tablet,
 * with an icon above each name, slid away while the reader goes down the page.
 * Else a line of links, for the header of a computer. « Réviser » carries the
 * number of exercises to do again today (use case R2).
 */
import { RouterLink, useRoute } from 'vue-router'
import { MAIN_ENTRIES, mainEntryOfPath, type MainEntryId } from '../domain/mainNav.ts'
import { PROJECT_MAP_ROUTE } from '../../catalog/application/contentPaths.ts'
import MoreMenu from './MoreMenu.vue'

defineProps<{ dueCount: number; bar?: boolean; tucked?: boolean }>()

const route = useRoute()
const ICONS: Readonly<Record<MainEntryId, string>> = {
  courses: 'M4 4h9v9H4zM16 4h4v9h-4zM4 16h6v4H4zM13 16h7v4h-7z',
  training: 'M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5',
  review: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5M9 12l2.3 2.3L15.5 10',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.5 15.5L21 21',
}
/** « page » for the page of the entry itself, « true » for a page inside it. */
function currentMark(id: MainEntryId, entryRoute: string) {
  if (route.path === entryRoute) return 'page'
  return mainEntryOfPath(route.path) === id ? 'true' : undefined
}
</script>

<template>
  <nav class="main-nav" :class="{ bar, tucked }" aria-label="Navigation principale">
    <RouterLink
      v-for="entry in MAIN_ENTRIES"
      :key="entry.id"
      :to="entry.route"
      class="main-entry"
      :aria-current="currentMark(entry.id, entry.route)"
    >
      <svg v-if="bar" aria-hidden="true" viewBox="0 0 24 24" class="entry-icon">
        <path :d="ICONS[entry.id]" />
      </svg>
      <span class="entry-name" :data-label="entry.label">{{ entry.label }}</span>
      <span v-if="entry.id === 'review' && dueCount > 0" class="due-count"
        >{{ dueCount
        }}<span class="visually-hidden">
          {{ dueCount > 1 ? 'exercices' : 'exercice' }} à refaire aujourd'hui</span
        ></span
      >
    </RouterLink>
    <RouterLink v-if="!bar" :to="PROJECT_MAP_ROUTE" class="main-entry project-entry">
      <span class="entry-name" data-label="Projet industriel">Projet industriel</span>
    </RouterLink>
    <MoreMenu :bar="bar" :tucked="tucked" />
  </nav>
</template>

<style scoped>
.main-nav {
  display: flex;
  gap: 1.375rem;
}

.main-entry {
  position: relative;
  display: flex;
  gap: 0.4rem;
  align-items: center;
  min-height: 2.75rem;
  border-bottom: 3px solid transparent;
  color: var(--color-text);
  text-decoration: none;
}

.main-entry:hover {
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

.main-entry[aria-current] {
  border-color: var(--color-text);
  font-weight: 650;
}

/* The room of the bold name is always kept: marking an entry does not push the others. */
.entry-name::after {
  display: block;
  height: 0;
  overflow: hidden;
  content: attr(data-label) / '';
  font-weight: 650;
  visibility: hidden;
}

.due-count {
  position: relative;
  min-width: 1.25rem;
  box-sizing: border-box;
  padding: 0 0.3rem;
  background: var(--color-green);
  color: var(--color-background);
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.25rem;
  text-align: center;
}

.bar {
  position: fixed;
  inset: auto 0 0;
  z-index: 9;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0;
  height: var(--bottom-bar);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  border-top: 1px solid var(--color-border);
  font-size: min(0.8125rem, 3.5vw);
  background: var(--color-surface);
  transition: transform var(--header-motion);
}

.bar.tucked {
  transform: translateY(100%);
}

.bar .main-entry {
  flex-direction: column;
  gap: 0.125rem;
  justify-content: center;
  margin-top: -1px;
  border-top: 3px solid transparent;
  border-bottom: 0;
  color: var(--color-muted);
  line-height: 1.2;
}

.bar .main-entry[aria-current] {
  border-color: var(--color-text);
  color: var(--color-text);
}

.bar .main-entry:focus-visible {
  outline-offset: -4px;
}

.entry-icon {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.bar .due-count {
  position: absolute;
  top: 0.25rem;
  left: calc(50% + 0.5rem);
}

@media (prefers-reduced-motion: reduce) {
  .bar {
    transition: none;
  }
}

@media print {
  .main-nav {
    display: none;
  }
}
</style>
