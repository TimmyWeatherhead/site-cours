<script setup lang="ts">
/** The way to « Projet industriel », in the colours of its phases: under the plan and in its subjects. */
import { RouterLink } from 'vue-router'
import { PROJECT_MAP_ROUTE } from '../../catalog/application/contentPaths.ts'
</script>

<template>
  <RouterLink :to="PROJECT_MAP_ROUTE" class="project-link">
    <span class="project-text">
      <span class="project-name">Projet industriel</span>
      <span>Qui écrit quoi, du besoin à la mise en service</span>
    </span>
    <span class="project-action">Ouvrir</span>
  </RouterLink>
</template>

<style scoped>
.project-link {
  display: flex;
  gap: 0.25rem 1rem;
  align-items: center;
  margin: 1rem 0;
  padding: 0.75rem 1rem;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
  color: var(--color-background);
  text-decoration: none;
}

.project-text {
  display: grid;
  flex: 1;
  line-height: 1.4;
}

.project-name {
  font-size: 1.1875rem;
  font-weight: 650;
}

.project-action {
  font-weight: 650;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.project-link:hover .project-name {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.project-link:focus-visible {
  outline: 3px solid var(--color-text);
  outline-offset: 2px;
}
</style>
