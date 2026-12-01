<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header class="site-header">
    <RouterLink to="/">Tous les cours</RouterLink>
  </header>
  <RouterView />
</template>

<style scoped>
.site-header {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem 1rem 0;
}
</style>
