<script setup lang="ts">
/**
 * The three tabs of the home page, written like folders of a terminal
 * (~/Cours, ~/Parcours, ~/Métiers). The current tab is underlined by the
 * gradient line of the author name.
 */
import { RouterLink } from 'vue-router'
import { HOME_TABS, type HomeTabId } from './homeTabs.ts'

defineProps<{ current: HomeTabId }>()
</script>

<template>
  <nav class="home-tabs" aria-label="Onglets de l'accueil">
    <RouterLink
      v-for="tab in HOME_TABS"
      :key="tab.id"
      :to="tab.route"
      class="home-tab"
      :class="{ current: tab.id === current }"
      :aria-current="tab.id === current ? 'page' : undefined"
      ><span class="prompt" aria-hidden="true">~/</span>{{ tab.label }}</RouterLink
    >
  </nav>
</template>

<style scoped>
.home-tabs {
  display: flex;
  gap: 0.25rem;
  margin: 0 0 1.5rem;
  border-bottom: 1px solid var(--color-border);
  /* Sideways only: no small vertical scroll bar (▲/▼) beside the tabs. */
  overflow-x: auto;
  overflow-y: hidden;
}

.home-tab {
  position: relative;
  padding: 0.6rem 0.9rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.95rem;
  text-decoration: none;
  white-space: nowrap;
}

.home-tab:hover {
  color: var(--color-text);
}

.home-tab .prompt {
  color: var(--color-green);
}

.home-tab.current {
  color: var(--color-text);
  font-weight: 600;
}

.home-tab.current::after {
  position: absolute;
  right: 0.5rem;
  bottom: 0;
  left: 0.5rem;
  height: 2px;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
  content: '';
}

.home-tab:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}
</style>
