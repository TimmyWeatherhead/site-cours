<script setup lang="ts">
/**
 * The tip sheets of every subject together, in the side bar under the
 * favorites (asked by Timmy on 2026-12-07). Folded at first, unfolded when
 * a tip sheet is being read; each subject names its sheets.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import type { SubjectDocument } from '../application/contentDocuments.ts'
import { tipSheets } from '../application/sidebarSections.ts'

const props = defineProps<{ subjects: readonly SubjectDocument[] }>()

const groups = computed(() => tipSheets(props.subjects))
const total = computed(() => groups.value.reduce((sum, group) => sum + group.sheets.length, 0))

const route = useRoute()
const reading = computed(() =>
  groups.value.some((group) =>
    group.sheets.some((sheet) => route.path === `${COURSE_ROUTE}/${sheet.id}`),
  ),
)
const open = ref(false)
watch(reading, (value) => value && (open.value = true), { immediate: true })
</script>

<template>
  <section v-if="total > 0" class="sidebar-tips" aria-label="Tips">
    <button type="button" class="tips-toggle" :aria-expanded="open" @click="open = !open">
      <span class="chevron" aria-hidden="true"></span>
      <span class="tips-title"><span class="bulb" aria-hidden="true">✦</span> tips</span>
      <span class="count"
        >{{ total }}<span class="unit">{{ total > 1 ? ' fiches' : ' fiche' }}</span></span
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
  margin: 1rem 0 0;
  padding: 0 0 0.625rem;
  border-bottom: 1px solid var(--color-border);
}

.sidebar-tips ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tips-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.15rem 0.4rem 0.15rem 0.55rem;
  border: none;
  border-radius: 0.4rem;
  background: none;
  color: var(--color-muted);
  font: inherit;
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
  font-family: var(--font-code);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bulb {
  color: var(--color-cyan);
}

.count {
  flex: none;
  min-width: 1.5rem;
  padding: 0.05rem 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
  text-align: center;
}

.unit {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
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
