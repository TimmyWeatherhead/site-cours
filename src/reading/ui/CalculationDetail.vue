<script setup lang="ts">
/**
 * « Détail des calculs » in the head of a course (choice B of Timmy): how many
 * steps of each calculation are shown, from the result alone to every step.
 * Not the school year: that is « Lire au niveau ». The choice is kept from
 * page to page; each calculation also has its own « − détail » / « + détail ».
 */
import { DETAIL_LEVELS, parseDetailRank } from '../domain/calculationDetail.ts'
import { useDetailRank } from './calculationDetail.ts'

const { rank, choose } = useDetailRank()

function onChange(event: Event) {
  const next = parseDetailRank((event.target as HTMLSelectElement).value)
  if (next !== undefined) choose(next)
}
</script>

<template>
  <label class="calculation-detail">
    <span class="calculation-detail-prompt reading-choice-label">Détail des calculs</span>
    <select class="reading-choice" :value="String(rank)" @change="onChange">
      <option v-for="level in DETAIL_LEVELS" :key="level.rank" :value="String(level.rank)">
        {{ level.name }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.calculation-detail {
  display: inline-flex;
  flex-wrap: nowrap;
  max-width: 100%;
  align-items: center;
  gap: 0.4rem;
  margin: 0.4rem 1rem 0 0;
}

.calculation-detail-prompt {
  font-family: var(--font-code);
  font-size: 0.875rem;
  color: var(--color-muted);
}

.calculation-detail-prompt::before {
  content: '≡ ' / '';
  color: var(--color-green);
}
</style>
