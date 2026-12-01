<script setup lang="ts">
/**
 * Frame of the site: header (all courses, search, catalog menu, display settings),
 * catalog side bar (V01), the current page and the credits of the courses (V16). On small screens the side bar
 * is hidden behind the « Menu » button and closes once a page is chosen.
 */
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
import CatalogSidebar from './catalog/ui/CatalogSidebar.vue'
import SiteCredits from './catalog/ui/SiteCredits.vue'
import { SEARCH_ROUTE } from './catalog/application/contentPaths.ts'

const menuOpen = ref(false)
const route = useRoute()
watch(
  () => route.fullPath,
  () => (menuOpen.value = false),
)
</script>

<template>
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  <header class="site-header">
    <button
      type="button"
      class="menu-button"
      aria-controls="catalogue"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      Menu
    </button>
    <RouterLink to="/">Tous les cours</RouterLink>
    <RouterLink :to="SEARCH_ROUTE" class="search-link">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="search-icon">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      Recherche
    </RouterLink>
    <DisplaySettings />
  </header>
  <div class="site-body">
    <aside id="catalogue" class="site-sidebar" :class="{ open: menuOpen }">
      <CatalogSidebar />
    </aside>
    <div id="contenu" class="site-content" tabindex="-1">
      <RouterView />
      <footer class="site-footer">
        <SiteCredits />
      </footer>
    </div>
  </div>
</template>

<style scoped>
.site-header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

.site-header :deep(.display-settings) {
  margin-inline-start: auto;
}

.search-link {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
}

.search-link:hover,
.search-link[aria-current='page'] {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.search-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
}

.menu-button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.site-sidebar {
  display: none;
  padding: 0 1rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

.site-sidebar.open {
  display: block;
}

.site-content {
  min-width: 0;
}

.site-content:focus {
  outline: none;
}

/* Visible only when reached with the keyboard (2-7). */
.skip-link {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 10;
  padding: 0.5rem 1rem;
  background: var(--color-surface);
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}

.site-footer {
  max-width: 66rem;
  margin: 2rem auto 0;
  padding: 1rem;
  border-top: 1px solid var(--color-border);
}

/* Wide screens: the side bar stays beside the page and the menu button goes. */
@media (min-width: 64rem) {
  .menu-button {
    display: none;
  }

  .site-body {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
  }

  .site-sidebar {
    display: block;
    position: sticky;
    top: 0;
    align-self: start;
    max-height: 100vh;
    overflow-y: auto;
    border-bottom: none;
    border-inline-end: 1px solid var(--color-border);
  }
}
</style>
