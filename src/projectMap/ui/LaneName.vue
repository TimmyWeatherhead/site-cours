<script setup lang="ts">
/** The head of a row of the map: the sign and the name of the actor, and what they do with the open document. */
import type { Actor } from '../domain/documentMap.ts'
import ActorIcon from './ActorIcon.vue'

defineProps<{ actor: Actor; chosen: boolean; badge: string }>()
defineEmits<{ choose: [] }>()
</script>

<template>
  <button type="button" :aria-pressed="chosen" @click="$emit('choose')">
    <ActorIcon :actor="actor.id" />
    <span class="lane-name">{{ actor.name }}</span>
    <span v-if="badge" class="badge">{{ badge }}</span>
  </button>
</template>

<style scoped>
button {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.lane-name {
  min-width: 0;
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1.2;
  overflow-wrap: break-word;
  hyphens: auto;
}

button:hover .lane-name {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.badge {
  padding: 0.05rem 0.35rem;
  border-radius: 0.2rem;
  background: var(--color-text);
  color: var(--color-background);
  font-size: 0.75rem;
  font-weight: 700;
}

/* The sign beside the name where the column has room for both. */
@container lanes (min-width: 82rem) {
  .lane-name {
    flex: 1 1 4rem;
    font-size: 0.88rem;
  }
}
</style>
