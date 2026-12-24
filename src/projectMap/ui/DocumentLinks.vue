<script setup lang="ts">
/** Documents named in a row, each one opening its sheet. */
defineProps<{
  documents: readonly { readonly id: string; readonly number: number; readonly title: string }[]
}>()
defineEmits<{ open: [id: string] }>()
</script>

<template>
  <span class="document-links">
    <button
      v-for="document in documents"
      :key="document.id"
      type="button"
      @click="$emit('open', document.id)"
    >
      {{ document.number }}. {{ document.title }}
    </button>
    <template v-if="documents.length === 0">aucun</template>
  </span>
</template>

<style scoped>
.document-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.9rem;
}

button {
  min-height: 2.25rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
</style>
