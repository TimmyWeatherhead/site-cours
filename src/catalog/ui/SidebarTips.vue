<script setup lang="ts">
/**
 * The tip sheets of every subject together, at the end of the side bar
 * (asked by Timmy on 2026-12-07). Folded at first: the sheet being read is
 * already shown with its chapter. Each subject names its sheets.
 */
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import type { SubjectDocument } from '../application/contentDocuments.ts'
import { tipSheets } from '../application/sidebarSections.ts'

const props = defineProps<{ subjects: readonly SubjectDocument[] }>()

const groups = computed(() => tipSheets(props.subjects))
const total = computed(() => groups.value.reduce((sum, group) => sum + group.sheets.length, 0))

const open = ref(false)
</script>

<template>
  <section v-if="total > 0" class="sidebar-tips" aria-label="Tips">
    <button type="button" class="tips-toggle" :aria-expanded="open" @click="open = !open">
      <span class="chevron" aria-hidden="true"></span>
      <span class="tips-title"><span class="bulb" aria-hidden="true">✦</span> Tips</span>
      <span class="count"
        >{{ total
        }}<span class="visually-hidden">{{ total > 1 ? ' fiches' : ' fiche' }}</span></span
      >
    </button>
    <ul class="tips-groups" :hidden="!open">
      <li v-for="group in groups" :key="group.subjectId">
        <span class="tips-subject">{{ group.subject }}</span>
        <ul>
          <li v-for="sheet in group.sheets" :key="sheet.id">
            <RouterLink :to="`${COURSE_ROUTE}/${sheet.id}`">{{ sheet.title }}</RouterLink>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.sidebar-tips {
  margin: 0;
}

.sidebar-tips ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tips-toggle {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 0.35rem 0.5rem;
  border: none;
  border-radius: 0.4rem;
  background: none;
  color: var(--color-text);
  font: inherit;
  font-size: 0.92rem;
  line-height: 1.3;
  text-align: start;
  cursor: pointer;
}

.tips-toggle:hover {
  color: var(--color-accent);
}

.tips-toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.chevron {
  width: 0.35rem;
  height: 0.35rem;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(-45deg);
  transition: transform 0.15s ease;
}

[aria-expanded='true'] > .chevron {
  transform: rotate(45deg);
}

@media (prefers-reduced-motion: reduce) {
  .chevron {
    transition: none;
  }
}

.tips-title {
  flex: 1;
}

.bulb {
  color: var(--color-cyan);
}

.count {
  position: relative;
  flex: none;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
}

.tips-subject {
  display: block;
  margin: 0.6rem 0 0.15rem 1.4rem;
  color: var(--color-cyan);
  font-family: var(--font-code);
  font-size: 0.75rem;
}

.tips-groups a {
  display: block;
  padding: 0.2rem 0 0.2rem 2rem;
  color: var(--color-text);
  font-size: 0.9rem;
  text-decoration: none;
}

.tips-groups a:hover,
.tips-groups a.router-link-active {
  color: var(--color-accent);
}
</style>
