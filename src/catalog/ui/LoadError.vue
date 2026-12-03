<script setup lang="ts">
/**
 * A load that failed, where there is little room (the side bar): a small
 * golden rosette in the colours of the error, what happened, and a way out
 * (« Réessayer » after a network error, « Recharger la page » after an
 * update of the site).
 */
import GoldenRosette from '../../app/errors/GoldenRosette.vue'
import type { ErrorKind } from '../../app/errors/errorKind.ts'

defineProps<{ kind: Exclude<ErrorKind, 'not-found'>; message: string }>()
defineEmits<{ retry: [] }>()

const reload = () => window.location.reload()
</script>

<template>
  <div class="load-error">
    <GoldenRosette :kind="kind" small />
    <div class="words">
      <p role="alert">{{ message }}</p>
      <button v-if="kind === 'network'" type="button" class="retry" @click="$emit('retry')">
        Réessayer
      </button>
      <button v-else type="button" class="reload" @click="reload">Recharger la page</button>
    </div>
  </div>
</template>

<style scoped>
.load-error {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.words {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
  min-width: 0;
}

.words p {
  margin: 0;
}

button {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
}

button:hover {
  border-color: var(--color-accent);
}
</style>
