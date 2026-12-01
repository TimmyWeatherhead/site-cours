<script setup lang="ts">
/**
 * Credits in the footer of every page (V16): to whom the courses are
 * attributed and under which licence, as written in the root index.md.
 * Nothing is shown when neither is given or the catalog cannot be loaded.
 */
import { computed, ref } from 'vue'
import { browseCatalog } from '../application/browseCatalog.ts'
import { useContentRepository } from './contentRepository.ts'

const author = ref<string | null>(null)
const licence = ref<string | null>(null)

browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status !== 'found') return
    // A catalog written before these fields existed has no such keys.
    author.value = result.catalog.author ?? null
    licence.value = result.catalog.licence ?? null
  },
  () => {},
)

const text = computed(() => {
  if (author.value && licence.value) {
    return `Cours écrits par ${author.value}, sous licence ${licence.value}.`
  }
  if (author.value) return `Cours écrits par ${author.value}.`
  if (licence.value) return `Cours sous licence ${licence.value}.`
  return ''
})
</script>

<template>
  <p v-if="text" class="site-credits">{{ text }}</p>
</template>

<style scoped>
.site-credits {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

/* A code comment; the « / '' » alt text keeps it from screen readers. */
.site-credits::before {
  content: '// ' / '';
}
</style>
