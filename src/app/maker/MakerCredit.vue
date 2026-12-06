<script setup lang="ts">
/** « Réalisé par Marklhor », small and pixelated (siteMaker.ts). */
import { MAKER_CREDIT } from './siteMaker.ts'
</script>

<template>
  <p class="maker-credit">{{ MAKER_CREDIT }}</p>
</template>

<style scoped>
.maker-credit {
  margin: 0;
  font-family: Silkscreen, var(--font-code);
  font-size: 0.62rem;
  letter-spacing: 0.06em;
  line-height: 1.4;
  color: var(--color-muted);
  opacity: 0.75;
  /* Crisp pixels: no smoothing of the square font. */
  -webkit-font-smoothing: none;
  font-smooth: never;
}
</style>
