<script setup lang="ts">
/** The sign of a domain of projects, drawn in the colour of the text beside it. */
defineProps<{ domain: string }>()
</script>

<template>
  <svg class="domain-icon" viewBox="0 0 24 24" aria-hidden="true">
    <g v-if="domain === 'growth'">
      <path d="M3 20h18M6 20v-6M11 20V9M16 20V4M13 6l3-3 3 3" />
    </g>
    <g v-else-if="domain === 'performance'">
      <path d="M4 18a8 8 0 1 1 16 0M12 18l4-6" />
    </g>
    <g v-else-if="domain === 'quality'">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </g>
    <g v-else-if="domain === 'digital'">
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <circle cx="10" cy="18" r="2.5" />
      <path d="M8.5 6.5l7 1M7 8.5l2.5 7M16.5 10l-5 6" />
    </g>
    <g v-else-if="domain === 'hse'">
      <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" />
      <path d="M12 8v8M8 12h8" />
    </g>
    <g v-else-if="domain === 'layout'">
      <path d="M3 4h8v7H3zM13 13h8v7h-8zM14 7h5v4M10 17H5v-4" />
    </g>
    <g v-else-if="domain === 'infrastructure'">
      <path d="M4 21V8l8-5 8 5v13M9 21v-7h6v7" />
    </g>
    <g v-else-if="domain === 'lifecycle'">
      <path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" />
    </g>
    <g v-else-if="domain === 'reliability'">
      <path d="M2 12h5l3-7 4 14 3-7h5" />
    </g>
    <g v-else-if="domain === 'protection'">
      <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 2 2 2 3 1-2 1-5 1-8z" />
    </g>
    <g v-else-if="domain === 'innovation'">
      <path d="M9 3h6M10 3v6L4 20h16L14 9V3M7 15h10" />
    </g>
    <g v-else-if="domain === 'continuity'">
      <path d="M13 2 5 14h6l-1 8 9-13h-6z" />
    </g>
  </svg>
</template>

<style scoped>
.domain-icon {
  flex: none;
  width: 1.6rem;
  height: 1.6rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}
</style>
