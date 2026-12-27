<script setup lang="ts">
/**
 * Table of contents of a course, the section being read marked (V03). Folded
 * inside the text, or `unfolded` beside it on a wide page (use case N6): it
 * then stays in sight, and slides by itself to keep the current section shown.
 */
import { nextTick, useTemplateRef, watch } from 'vue'
import type { CourseDocument } from '../application/contentDocuments.ts'

const props = defineProps<{
  entries: CourseDocument['toc']
  activeAnchor?: string
  unfolded?: boolean
}>()

const box = useTemplateRef<HTMLElement>('box')
watch(
  () => props.activeAnchor,
  async () => {
    if (!props.unfolded || !box.value) return
    await nextTick()
    const current = box.value.querySelector<HTMLElement>('[aria-current]')
    if (!current) return
    const frame = box.value.getBoundingClientRect()
    const place = current.getBoundingClientRect()
    if (place.top < frame.top || place.bottom > frame.bottom) {
      box.value.scrollTop += place.top - frame.top - (frame.height - place.height) / 2
    }
  },
)
</script>

<template>
  <nav ref="box" aria-label="Sommaire" class="toc" :class="{ unfolded }">
    <component :is="unfolded ? 'div' : 'details'">
      <component :is="unfolded ? 'p' : 'summary'" class="toc-title">Sommaire</component>
      <ul>
        <li v-for="entry in entries" :key="entry.anchor" :style="{ '--depth': entry.depth - 1 }">
          <a
            :href="`#${entry.anchor}`"
            :aria-current="entry.anchor === activeAnchor ? 'location' : undefined"
            >{{ entry.number }} {{ entry.text }}</a
          >
        </li>
      </ul>
    </component>
  </nav>
</template>

<style scoped>
.toc {
  margin-block: 1rem;
  line-height: 1.5;
}

.toc-title {
  margin: 0;
  font-weight: 650;
}

summary.toc-title {
  cursor: pointer;
}

.toc ul {
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
}

.toc li {
  margin-block: 0;
}

.toc a {
  display: block;
  padding: 0.2rem 0.5rem 0.2rem calc(0.75rem + var(--depth) * 1em);
  border-inline-start: 3px solid var(--color-border);
  color: var(--color-muted);
  text-decoration: none;
}

.toc a:hover {
  color: var(--color-text);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.toc a[aria-current='location'] {
  border-inline-start-color: var(--tint, var(--color-accent));
  color: var(--color-text);
  font-weight: 650;
}

.toc.unfolded {
  position: sticky;
  top: calc(var(--header-height, 0px) + 1rem);
  max-height: calc(100vh - var(--header-height, 0px) - 2rem);
  margin: 0;
  /* Below the coloured path of the course, which crosses the page. */
  padding-top: 0;
  overflow-y: auto;
  font-size: 0.875rem;
  line-height: 1.4;
}
</style>
