<script setup lang="ts">
/**
 * The author of the courses, as written in the root index.md, in the middle
 * of the header on wide screens: the first name light, the rest bold, in
 * spaced capitals with the aurora gradient of the course titles. Nothing is
 * shown when no author is given or the catalog cannot be loaded. The name
 * leads to the home page and its tabs Cours, Parcours and Métiers.
 */
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { browseCatalog } from '../application/browseCatalog.ts'
import { useContentRepository } from './contentRepository.ts'

const author = ref<string | null>(null)

browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status === 'found') author.value = result.catalog.author ?? null
  },
  () => {},
)

const HOME_LABEL = 'Accueil'

const parts = computed(() => {
  const name = author.value?.trim() ?? ''
  const space = name.indexOf(' ')
  return space < 0
    ? { first: '', last: name }
    : { first: name.slice(0, space), last: name.slice(space + 1) }
})
</script>

<template>
  <p v-if="parts.last" class="site-author">
    <RouterLink to="/" class="site-author-link" :aria-label="`${HOME_LABEL} : ${author?.trim()}`"
      ><template v-if="parts.first"
        ><span class="first">{{ parts.first }}</span
        >{{ ' ' }}</template
      ><span class="last">{{ parts.last }}</span></RouterLink
    >
  </p>
</template>

<style scoped>
.site-author {
  display: none;
}

@media (min-width: 64rem) {
  .site-author {
    display: block;
    position: absolute;
    top: 50%;
    left: 50%;
    margin: 0;
    padding-bottom: 0.3rem;
    transform: translate(-50%, -50%);
    white-space: nowrap;
    font-size: 1.05rem;
    font-weight: 300;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: transparent;
    /* The aurora gradient of the course titles, then a thin underline from blue to violet. */
    background:
      linear-gradient(100deg, var(--color-text) 20%, var(--color-accent) 60%, var(--color-violet))
        text,
      linear-gradient(90deg, transparent, var(--color-accent), var(--color-violet), transparent)
        bottom / 100% 1px no-repeat;
    -webkit-background-clip: text, border-box;
    background-clip: text, border-box;
  }

  .last {
    font-weight: 600;
  }
}

/* Smartphones: on the first line of the header, beside the cube (App.vue). */
@media (max-width: 39.99rem) {
  .site-author {
    display: block;
    min-width: 0;
    margin: 0;
    padding-bottom: 0.2rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 0.8rem;
    font-weight: 300;
    letter-spacing: clamp(0.06em, 3vw - 0.6rem, 0.18em);
    text-transform: uppercase;
    color: transparent;
    background:
      linear-gradient(100deg, var(--color-text) 20%, var(--color-accent) 60%, var(--color-violet))
        text,
      linear-gradient(90deg, transparent, var(--color-accent), var(--color-violet), transparent)
        bottom / 100% 1px no-repeat;
    -webkit-background-clip: text, border-box;
    background-clip: text, border-box;
  }

  .last {
    font-weight: 600;
  }
}

/* The name stays painted by the gradient of the paragraph: the link adds no colour or line. */
.site-author-link {
  color: inherit;
  text-decoration: none;
}

.site-author-link:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: 0.25rem;
  border-radius: 0.2rem;
}

@media (forced-colors: active) {
  .site-author {
    background: none;
    color: CanvasText;
  }
}
</style>
