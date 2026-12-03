<script setup lang="ts">
/** A load that failed (most often the network): what happened, and a way to try again. */
defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="load-error">
    <p role="alert">{{ message }}</p>
    <button type="button" class="retry" @click="$emit('retry')">Réessayer</button>
  </div>
</template>

<style scoped>
.load-error {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
}

.load-error p {
  margin: 0;
}

.retry {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
}

.retry:hover {
  border-color: var(--color-accent);
}
</style>
