<script setup lang="ts">
/** The sign of an actor of the project, drawn in the colour of the text beside it. */
defineProps<{ actor: string }>()
</script>

<template>
  <svg class="actor-icon" viewBox="0 0 24 24" aria-hidden="true">
    <g v-if="actor === 'client'">
      <path d="M3 21V10l6 4v-4l6 4V4h6v17z" />
      <path d="M8 18h2M14 18h2" />
    </g>
    <g v-else-if="actor === 'sponsor'">
      <circle cx="12" cy="12" r="9" />
      <path d="M15 8.5a4 4 0 1 0 0 7M7 11h5M7 13.5h5" />
    </g>
    <g v-else-if="actor === 'lead'">
      <path d="M5 21V4h13l-3 4 3 4H5" />
    </g>
    <g v-else-if="actor === 'design'">
      <path d="M4 20 14 4l6 16zM11 14h4" />
    </g>
    <g v-else-if="actor === 'purchasing'">
      <path d="M3 4h3l2 11h10l2-8H7" />
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
    </g>
    <g v-else-if="actor === 'hse'">
      <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" />
      <path d="M12 8v8M8 12h8" />
    </g>
    <g v-else-if="actor === 'maintenance'">
      <path d="M20 7a5 5 0 0 1-7 5l-7 8-3-3 8-7a5 5 0 0 1 6-6l-3 3 2 2z" />
    </g>
    <g v-else-if="actor === 'quality'">
      <path d="M4 5h16M4 5v9M20 5v4M8 5v6M12 5v4M16 5v6" />
      <path d="M8 18l3 3 6-7" />
    </g>
    <g v-else-if="actor === 'facilities'">
      <path d="M13 2 5 14h6l-1 8 9-13h-6z" />
    </g>
    <g v-else-if="actor === 'it'">
      <rect x="3" y="4" width="18" height="12" rx="1" />
      <path d="M8 20h8M12 16v4" />
    </g>
    <g v-else-if="actor === 'logistics'">
      <path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </g>
    <g v-else-if="actor === 'finance'">
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H2" />
    </g>
    <g v-else-if="actor === 'staff'">
      <circle cx="8" cy="8" r="3" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 5" />
    </g>
    <g v-else-if="actor === 'supplier'">
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"
      />
    </g>
    <g v-else-if="actor === 'inspection'">
      <circle cx="10" cy="10" r="6" />
      <path d="M15 15l6 6M7.5 10l2 2 3.5-4" />
    </g>
  </svg>
</template>

<style scoped>
.actor-icon {
  flex: none;
  width: 1.4rem;
  height: 1.4rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}
</style>
