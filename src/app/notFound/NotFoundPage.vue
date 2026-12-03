<script setup lang="ts">
/** Page shown for an address that leads nowhere. */
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import NotFoundNotice from './NotFoundNotice.vue'

defineProps<{ path: string }>()

setPageTitle('Page introuvable')
</script>

<template>
  <main class="not-found-page">
    <NotFoundNotice
      :path="path"
      title="Page introuvable"
      message="Cette adresse ne mène à aucune page du site (erreur 404)."
    />
  </main>
</template>

<style scoped>
.not-found-page {
  max-width: 40rem;
  margin: 0 auto;
  padding: 1rem;
}
</style>
