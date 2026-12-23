<script setup lang="ts">
/**
 * The name of the site, in the middle of the header on wide screens and
 * beside the cube on smartphones: the first name light, the rest bold, in
 * spaced capitals with the aurora gradient of the course titles. The name is
 * a setting of the admin (config/site.json, identity.siteName), apart from
 * the author of the courses. It leads to the home page and its tabs Cours,
 * Parcours and Métiers.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { splitSiteName } from './domain/siteName.ts'
import { SITE_NAME } from './siteName.ts'

const props = withDefaults(defineProps<{ name?: string }>(), { name: SITE_NAME })

const HOME_LABEL = 'Accueil'

const parts = computed(() => splitSiteName(props.name))
</script>

<template>
  <p v-if="parts.last" class="site-name">
    <RouterLink to="/" class="site-name-link" :aria-label="`${HOME_LABEL} : ${name.trim()}`"
      ><template v-if="parts.first"
        ><span class="first">{{ parts.first }}</span
        >{{ ' ' }}</template
      ><span class="last">{{ parts.last }}</span></RouterLink
    >
  </p>
</template>

<style scoped>
.site-name {
  display: none;
}

@media (min-width: 64rem) {
  .site-name {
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
  .site-name {
    display: block;
    min-width: 0;
    margin: 0;
    padding-bottom: 0.2rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    /* With the large text size, the name still leaves room for ~/C: on a small screen. */
    font-size: min(0.8rem, 3.6vw);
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
.site-name-link {
  color: inherit;
  text-decoration: none;
}

.site-name-link:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: 0.25rem;
  border-radius: 0.2rem;
}

@media (forced-colors: active) {
  .site-name {
    background: none;
    color: CanvasText;
  }
}
</style>
