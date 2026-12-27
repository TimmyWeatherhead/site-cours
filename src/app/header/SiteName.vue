<script setup lang="ts">
/**
 * The name of the site at the start of the header, as on Timmy's home page:
 * the cube, the first name light, the rest bold. The name is a setting of the
 * admin (config/site.json, identity.siteName), apart from the author of the
 * courses. It leads to Timmy's home page, out of the course site; « Cours »,
 * beside it, leads to the plan of the courses (MainNav.vue).
 */
import { computed } from 'vue'
import { TIMMY_HOME } from '../../navigation/domain/timmyHome.ts'
import SiteLogo from './SiteLogo.vue'
import { splitSiteName } from './domain/siteName.ts'
import { SITE_NAME } from './siteName.ts'

const props = withDefaults(defineProps<{ name?: string }>(), { name: SITE_NAME })

const HOME_LABEL = 'Accueil'

const parts = computed(() => splitSiteName(props.name))
</script>

<template>
  <p v-if="parts.last" class="site-name">
    <a :href="TIMMY_HOME" class="site-name-link" :aria-label="`${HOME_LABEL} : ${name.trim()}`"
      ><SiteLogo /><span
        ><template v-if="parts.first"
          ><span class="first">{{ parts.first }}</span
          >{{ ' ' }}</template
        ><span class="last">{{ parts.last }}</span></span
      ></a
    >
  </p>
</template>

<style scoped>
.site-name {
  min-width: 0;
  margin: 0;
}

.site-name-link {
  display: inline-flex;
  gap: 0.75rem;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text);
  font-size: 1.1875rem;
  font-weight: 300;
  line-height: 1.2;
  text-decoration: none;
}

.site-name-link:hover .last {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.last {
  font-weight: 700;
}

/* Smartphones: the name still fits beside the menu and the display settings. */
@media (max-width: 29.99rem) {
  .site-name-link {
    gap: 0.5rem;
    font-size: min(1.0625rem, 4.4vw);
  }
}
</style>
