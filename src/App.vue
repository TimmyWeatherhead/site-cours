<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
</script>

<template>
  <header class="site-header">
    <RouterLink to="/">Tous les cours</RouterLink>
    <DisplaySettings />
  </header>
  <RouterView />
</template>

<style scoped>
.site-header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: space-between;
  align-items: center;
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem 1rem 0;
}
</style>
