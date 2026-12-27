<script setup lang="ts">
/** What a page that lists courses says when the catalog did not come. */
import ErrorNotice from '../../app/errors/ErrorNotice.vue'

defineProps<{ updated: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <ErrorNotice
    v-if="updated"
    kind="updated"
    title="Site mis à jour"
    message="Le site a été mis à jour : recharge la page."
  />
  <ErrorNotice
    v-else
    kind="network"
    title="Chargement impossible"
    message="Les cours n'ont pas pu être chargés. Vérifie ta connexion puis réessaie."
    @retry="$emit('retry')"
  />
</template>
