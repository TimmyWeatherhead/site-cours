<script setup lang="ts">
/**
 * What a visitor sees when something goes wrong: the golden rosette, in the
 * colours of the kind of error, a title, a message and a way out. Not found:
 * the address asked for, and links to every course and to the search.
 * Network: « Réessayer ». Site updated: « Recharger la page ».
 */
import { RouterLink } from 'vue-router'
import GoldenRosette from './GoldenRosette.vue'
import type { ErrorKind } from './errorKind.ts'

const { heading = 'h1' } = defineProps<{
  kind: ErrorKind
  title: string
  message: string
  /** The address asked for, shown as a command. */
  path?: string
  /** Level of the title: h2 under a page that already has its h1, h3 inside a part of it. */
  heading?: 'h1' | 'h2' | 'h3'
}>()
defineEmits<{ retry: [] }>()

const reload = () => window.location.reload()
</script>

<template>
  <div :class="['error-notice', `kind-${kind}`]">
    <GoldenRosette :kind="kind" />
    <p v-if="path" class="command"><span class="prompt">$ cd</span> {{ path }}</p>
    <component :is="heading" class="aurora-title">{{ title }}</component>
    <p :role="kind === 'not-found' ? undefined : 'alert'">{{ message }}</p>
    <p class="ways">
      <button v-if="kind === 'network'" type="button" class="way retry" @click="$emit('retry')">
        Réessayer
      </button>
      <button v-if="kind === 'updated'" type="button" class="way reload" @click="reload">
        Recharger la page
      </button>
      <RouterLink :to="{ name: 'home' }" class="way"
        ><span class="prompt">~/</span>Tous les cours</RouterLink
      >
      <RouterLink v-if="kind === 'not-found'" :to="{ name: 'search' }" class="way"
        >Rechercher un cours</RouterLink
      >
    </p>
  </div>
</template>

<style scoped>
.error-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

/* The title takes the colours of the rosette (readable on both themes). */
.kind-network .aurora-title {
  background-image: linear-gradient(
    100deg,
    var(--color-text) 30%,
    var(--color-orange) 70%,
    var(--color-pink)
  );
}

.kind-updated .aurora-title {
  background-image: linear-gradient(
    100deg,
    var(--color-text) 30%,
    var(--color-green) 70%,
    var(--color-cyan)
  );
}

.command {
  margin: 1rem 0 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  overflow-wrap: anywhere;
}

.prompt {
  color: var(--color-green);
}

h1,
h2 {
  margin: 1rem 0 0.5rem;
}

.command + h1,
.command + h2 {
  margin-top: 0.5rem;
}

.ways {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.way {
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
  padding: 0.5rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  text-decoration: none;
}

.way:hover {
  border-color: var(--color-accent);
}
</style>
