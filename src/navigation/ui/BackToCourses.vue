<script setup lang="ts">
/** The way back to the plan, at the top of the pages it leads to. */
import { RouterLink } from 'vue-router'

const { to = '/' } = defineProps<{ to?: string }>()
</script>

<template>
  <RouterLink :to="to" class="back-to-courses">Tous les cours</RouterLink>
</template>

<style scoped>
.back-to-courses {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: inherit;
  font-weight: 600;
  text-underline-offset: 0.2em;
}

.back-to-courses:focus-visible {
  outline-color: currentColor;
}

@media print {
  .back-to-courses {
    display: none;
  }
}
</style>
